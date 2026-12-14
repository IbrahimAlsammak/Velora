package com.velora.backend.dto;

import java.util.List;

/** Everything the home page needs, in one answer. */
public record HomeDto(
        List<ProductDto> featured,
        List<ProductDto> newArrivals,
        List<HomeCategory> categories) {

    /**
     * A category tile: name + how many products + the main photos of its products (up to 10),
     * shown one after another. Empty list = no photos -> the tile shows the category's first letter.
     */
    public record HomeCategory(Long id, String name, String slug, String description,
                               long productCount, List<String> images) {}
}
