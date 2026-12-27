const express = require("express");
const Product = require("../models/Product");

const router = express.Router();

// GET ALL PRODUCTS
router.get("/", async (req, res) => {
    try {
        const products = await Product.find();

        res.status(200).json(products);

    } catch (error) {
        console.error("Fetch products error:", error.message);

        res.status(500).json({
            message: "Unable to fetch products."
        });
    }
});

module.exports = router;
