package com.velora.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Data shapes for the admin "Sales report". */
public final class ReportDtos {

    private ReportDtos() {}

    public enum Period { DAY, WEEK, MONTH, YEAR }

    /**
     * One bar of the chart: a day, a week (starting Monday) or a month.
     * profit = sales minus what the pieces cost you (null = no cost prices known for these sales).
     */
    public record Bucket(LocalDate start, long orders, BigDecimal sales, long items, BigDecimal profit) {}

    /** Numbers for one period, e.g. "this week". margin = profit as % of sales (null = unknown). */
    public record Summary(long orders, BigDecimal sales, long items, BigDecimal averageOrder,
                          BigDecimal profit, BigDecimal margin) {}

    public record TopProduct(String name, long quantity, BigDecimal sales, BigDecimal profit) {}

    public record SalesReport(
            Period period,
            String timezone,
            List<Bucket> buckets,       // oldest first
            Summary current,            // today / this week / this month
            Summary previous,           // yesterday / last week / last month
            Summary total,              // the whole chart range
            List<TopProduct> topProducts,
            long piecesWithoutCost) {}  // pieces sold whose product has no cost price -> left out of the profit
}
