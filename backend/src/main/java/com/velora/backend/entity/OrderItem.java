package com.velora.backend.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One line of an order, e.g. "2 x Linen Maxi Dress, Olive, M".
 * We COPY the name and price at the moment of buying ("snapshot"),
 * so old orders don't change if you edit the product's price later.
 */
@Entity
@Table(name = "order_items")
@Getter
@Setter
@NoArgsConstructor
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private Order order;

    /**
     * Link to the product (for putting stock back when an order is cancelled).
     * Empty if the product was deleted later - the order still keeps its own copy of
     * the name, colour, size and price below, so it always shows correctly.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(nullable = false, length = 150) private String productName;
    @Column(length = 40)                    private String color;
    @Column(length = 20)                    private String size;
    @Column(nullable = false)               private int quantity;

    @Column(nullable = false, precision = 10, scale = 2) private BigDecimal unitPrice;
    @Column(nullable = false, precision = 10, scale = 2) private BigDecimal lineTotal;

    /**
     * What ONE piece cost you at the moment of the sale (copied from the product, like the price).
     * Used for profit. Empty for orders placed before cost prices existed.
     */
    @Column(precision = 10, scale = 2) private BigDecimal unitCost;
}
