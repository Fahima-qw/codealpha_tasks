
const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("./models/Product");

const products = [
    // CLOTHING
    {
        name: "Blush Pink Ethnic Suit",
        image: "Clothing (1).jpg",
        category: "Clothing",
        price: 1899,
        description: "Elegant pink ethnic outfit with a graceful traditional look."
    },
    {
        name: "Floral Printed Suit",
        image: "Clothing (2).jpg",
        category: "Clothing",
        price: 1699,
        description: "Beautiful floral printed ethnic wear for everyday elegance."
    },
    {
        name: "Blue Floral Kurta Set",
        image: "Clothing (3).jpg",
        category: "Clothing",
        price: 1999,
        description: "Traditional blue printed outfit with a sophisticated finish."
    },
    {
        name: "Denim Casual Outfit",
        image: "Clothing (4).jpg",
        category: "Clothing",
        price: 1499,
        description: "Smart casual denim combination for a relaxed everyday style."
    },
    {
        name: "Maroon Casual Top",
        image: "Clothing (5).jpg",
        category: "Clothing",
        price: 899,
        description: "Classic maroon top designed for effortless casual styling."
    },
    {
        name: "Blush Printed Blouse",
        image: "Clothing (6).jpg",
        category: "Clothing",
        price: 1199,
        description: "Soft pink printed blouse with a delicate feminine appeal."
    },
    {
        name: "Burgundy Flared Skirt",
        image: "Clothing (7).jpg",
        category: "Clothing",
        price: 1299,
        description: "Rich burgundy skirt with a beautiful flowy silhouette."
    },

    // BAGS
    {
        name: "Burgundy Shoulder Bag",
        image: "Bag (1).jpg",
        category: "Bags",
        price: 1499,
        description: "Elegant burgundy shoulder bag for everyday essentials."
    },
    {
        name: "Classic Black Tote",
        image: "Bag (2).jpg",
        category: "Bags",
        price: 2199,
        description: "Statement black tote with a timeless luxury-inspired look."
    },
    {
        name: "Ivory Mini Backpack",
        image: "Bag (3).jpg",
        category: "Bags",
        price: 1699,
        description: "Chic ivory backpack with a soft neutral finish."
    },
    {
        name: "Burgundy Mini Handbag",
        image: "Bag (4).jpg",
        category: "Bags",
        price: 1799,
        description: "Compact burgundy handbag for stylish outings."
    },
    {
        name: "Chocolate Brown Handbag",
        image: "Bag (5).jpg",
        category: "Bags",
        price: 1899,
        description: "Minimal brown handbag with a timeless silhouette."
    },
    {
        name: "Cream Shoulder Bag",
        image: "Bag (6).jpg",
        category: "Bags",
        price: 1599,
        description: "Elegant cream shoulder bag that complements neutral outfits."
    },
    {
        name: "Classic Brown Tote",
        image: "Bag (7).jpg",
        category: "Bags",
        price: 1999,
        description: "Spacious brown tote designed for everyday use."
    },

    // ACCESSORIES
    {
        name: "Golden Statement Necklace",
        image: "Accessories (1).jpg",
        category: "Accessories",
        price: 799,
        description: "Traditional gold-tone statement necklace for special occasions."
    },
    {
        name: "Delicate Pearl Bracelet",
        image: "Accessories (2).jpg",
        category: "Accessories",
        price: 499,
        description: "Elegant bracelet with a delicate pearl-inspired design."
    },
    {
        name: "Minimal Gold Pendant",
        image: "Accessories (3).jpg",
        category: "Accessories",
        price: 599,
        description: "Simple pendant necklace for everyday elegance."
    },
    {
        name: "Classic Black Sunglasses",
        image: "Accessories (4).jpg",
        category: "Accessories",
        price: 899,
        description: "Sleek black sunglasses with a timeless frame."
    },
    {
        name: "Gold Cuff Bracelet",
        image: "Accessories 1 (1).jpg",
        category: "Accessories",
        price: 699,
        description: "Minimal gold-tone bracelet with a refined finish."
    },
    {
        name: "Golden Pendant Necklace",
        image: "Accessories 1 (2).jpg",
        category: "Accessories",
        price: 649,
        description: "Delicate gold-tone necklace for a subtle statement."
    },

    // FOOTWEAR
    {
        name: "Classic Beige Flats",
        image: "Footwear (1).jpg",
        category: "Footwear",
        price: 999,
        description: "Elegant beige flats for comfortable everyday styling."
    },
    {
        name: "Brown Casual Sandals",
        image: "Footwear (2).jpg",
        category: "Footwear",
        price: 899,
        description: "Versatile brown sandals with a minimal design."
    },
    {
        name: "Burgundy Party Heels",
        image: "Footwear (3).jpg",
        category: "Footwear",
        price: 1399,
        description: "Stylish burgundy heels for special occasions."
    },
    {
        name: "Elegant Cream Flats",
        image: "Footwear (4).jpg",
        category: "Footwear",
        price: 1099,
        description: "Minimal cream footwear for everyday outfits."
    },
    {
        name: "Neutral Everyday Sandals",
        image: "Footwear (5).jpg",
        category: "Footwear",
        price: 1199,
        description: "Comfortable neutral sandals with a versatile design."
    },
    {
        name: "Classic Brown Flats",
        image: "Footwear (6).jpg",
        category: "Footwear",
        price: 999,
        description: "Classic brown flats for effortless styling."
    }
];

async function seedProducts() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        for (const product of products) {
            await Product.updateOne(
                { name: product.name },
                { $set: product },
                { upsert: true }
            );
        }

        console.log("VELORA products seeded successfully!");
        console.log(`Total products processed: ${products.length}`);

    } catch (error) {
        console.error("Product seeding failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

seedProducts();
