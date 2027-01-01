package com.velora.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.velora.backend.dto.ReportDtos.Bucket;
import com.velora.backend.dto.ReportDtos.Period;
import com.velora.backend.dto.ReportDtos.SalesReport;
import com.velora.backend.dto.ReportDtos.Summary;
import com.velora.backend.dto.ReportDtos.TopProduct;
import com.velora.backend.entity.Order;
import com.velora.backend.entity.OrderItem;
import com.velora.backend.entity.OrderStatus;
import com.velora.backend.repository.OrderRepository;

/**
 * The admin "Sales report": sales and orders per day / week / month.
 * Only DELIVERED orders count as sales (pending, paid, shipped and cancelled don't), and only the
 * products - the delivery fee is not counted. Days are counted in the store's time zone (Lebanon).
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    /** The statuses that count as a real sale. */
    private static final List<OrderStatus> SOLD = List.of(OrderStatus.DELIVERED);

    private final OrderRepository orderRepository;
    private final ZoneId zone;

    public ReportService(OrderRepository orderRepository, @Value("${velora.timezone}") String timezone) {
        this.orderRepository = orderRepository;
        this.zone = ZoneId.of(timezone);
    }

    public SalesReport sales(Period period) {
        // How many bars: last 30 days, 12 weeks, 12 months or 5 years
        int count = switch (period) {
            case DAY -> 30;
            case WEEK, MONTH -> 12;
            case YEAR -> 5;
        };
        LocalDate currentStart = bucketStart(LocalDate.now(zone), period);

        // Empty buckets first (so days with no sales still show as 0), oldest -> newest
        Map<LocalDate, Totals> buckets = new LinkedHashMap<>();
        for (int i = count - 1; i >= 0; i--) {
            buckets.put(minus(currentStart, period, i), new Totals());
        }
        LocalDate firstStart = buckets.keySet().iterator().next();

        // Delivered orders since the first bar
        List<Order> orders = orderRepository.findByCreatedAtGreaterThanEqualAndStatusIn(
                firstStart.atStartOfDay(zone).toInstant(), SOLD);

        Map<String, TopTotals> products = new HashMap<>();
        Totals total = new Totals();
        for (Order o : orders) {
            LocalDate day = o.getCreatedAt().atZone(zone).toLocalDate();
            Totals bucket = buckets.get(bucketStart(day, period));
            if (bucket == null) continue;
            int items = o.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
            // products only - the delivery fee is not a sale
            bucket.add(o.getSubtotal(), items);
            total.add(o.getSubtotal(), items);
            for (OrderItem item : o.getItems()) {
                BigDecimal unitCost = costOf(item);
                bucket.addLine(item, unitCost);
                total.addLine(item, unitCost);
                products.computeIfAbsent(item.getProductName(), k -> new TopTotals())
                        .add(item, unitCost);
            }
        }

        List<Bucket> bucketList = new ArrayList<>();
        buckets.forEach((start, t) -> bucketList.add(new Bucket(start, t.orders, t.sales, t.items, t.profit())));

        // "Previous" = the bar before the current one (yesterday / last week / last month / last year)
        Totals current = buckets.get(currentStart);
        Totals previous = buckets.getOrDefault(minus(currentStart, period, 1), new Totals());

        List<TopProduct> top = products.entrySet().stream()
                .map(e -> new TopProduct(e.getKey(), e.getValue().quantity, e.getValue().sales, e.getValue().profit()))
                .sorted(Comparator.comparingLong(TopProduct::quantity).reversed()
                        .thenComparing(TopProduct::sales, Comparator.reverseOrder()))
                .limit(5)
                .toList();

        return new SalesReport(period, zone.getId(), bucketList,
                current.summary(), previous.summary(), total.summary(), top, total.piecesWithoutCost);
    }

    /**
     * What one piece of this order line cost you: the cost saved with the order,
     * or (older orders, saved before cost prices existed) the product's cost price today.
     * null = unknown (no cost price filled in).
     */
    private static BigDecimal costOf(OrderItem item) {
        if (item.getUnitCost() != null) return item.getUnitCost();
        return item.getProduct() != null ? item.getProduct().getCostPrice() : null;
    }

    /** Profit of one order line: what it sold for minus what the pieces cost you. */
    private static BigDecimal lineProfit(OrderItem item, BigDecimal unitCost) {
        return item.getLineTotal().subtract(unitCost.multiply(BigDecimal.valueOf(item.getQuantity())));
    }

    /** The first day of the day/week/month/year that contains this date. Weeks start on Monday. */
    private static LocalDate bucketStart(LocalDate date, Period period) {
        return switch (period) {
            case DAY -> date;
            case WEEK -> date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTH -> date.withDayOfMonth(1);
            case YEAR -> date.withDayOfYear(1);
        };
    }

    private static LocalDate minus(LocalDate start, Period period, int n) {
        return switch (period) {
            case DAY -> start.minusDays(n);
            case WEEK -> start.minusWeeks(n);
            case MONTH -> start.minusMonths(n);
            case YEAR -> start.minusYears(n);
        };
    }

    /**
     * Profit is only counted from lines whose cost we know - a line without a cost price
     * is left out of the profit (instead of counting it as free, which would show too much profit).
     */
    private static class ProfitTotals {
        BigDecimal profit = BigDecimal.ZERO;
        BigDecimal salesWithCost = BigDecimal.ZERO; // sales of the lines with a known cost (for the margin %)
        long piecesWithoutCost;

        void addLine(OrderItem item, BigDecimal unitCost) {
            if (unitCost == null) {
                piecesWithoutCost += item.getQuantity();
                return;
            }
            profit = profit.add(lineProfit(item, unitCost));
            salesWithCost = salesWithCost.add(item.getLineTotal());
        }

        /** null = nothing sold with a known cost, so no profit can be shown. */
        BigDecimal profit() {
            return salesWithCost.signum() == 0 && piecesWithoutCost > 0 ? null : profit;
        }

        /** Profit as % of sales, e.g. 37.5 -> you keep $0.375 of every $1. null = unknown. */
        BigDecimal margin() {
            return salesWithCost.signum() == 0 ? null
                    : profit.multiply(BigDecimal.valueOf(100)).divide(salesWithCost, 1, RoundingMode.HALF_UP);
        }
    }

    /** Running totals for one bucket. */
    private static final class Totals extends ProfitTotals {
        long orders;
        long items;
        BigDecimal sales = BigDecimal.ZERO;

        void add(BigDecimal amount, int itemCount) {
            orders++;
            items += itemCount;
            sales = sales.add(amount);
        }

        Summary summary() {
            BigDecimal average = orders == 0 ? BigDecimal.ZERO
                    : sales.divide(BigDecimal.valueOf(orders), 2, RoundingMode.HALF_UP);
            return new Summary(orders, sales, items, average, profit(), margin());
        }
    }

    private static final class TopTotals extends ProfitTotals {
        long quantity;
        BigDecimal sales = BigDecimal.ZERO;

        void add(OrderItem item, BigDecimal unitCost) {
            quantity += item.getQuantity();
            sales = sales.add(item.getLineTotal());
            addLine(item, unitCost);
        }
    }
}
