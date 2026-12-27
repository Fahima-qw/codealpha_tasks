const express = require("express");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// GET USER CART
router.get("/", authMiddleware, async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.user.userId })
            .populate("items.product");

        if (!cart) {
            cart = await Cart.create({ user: req.user.userId, items: [] });
        }

        res.status(200).json(cart);
    } catch (error) {
        console.error("GET CART ERROR:", error);
        res.status(500).json({ message: "Unable to fetch cart." });
    }
});

// ADD PRODUCT TO CART
router.post("/add", authMiddleware, async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({ message: "Invalid quantity." });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        let cart = await Cart.findOne({ user: req.user.userId });

        if (!cart) {
            cart = new Cart({ user: req.user.userId, items: [] });
        }

        const item = cart.items.find(
            item => item.product.toString() === productId
        );

        if (item) {
            item.quantity += quantity;
        } else {
            cart.items.push({ product: productId, quantity });
        }

        await cart.save();
        await cart.populate("items.product");

        res.status(200).json(cart);
    } catch (error) {
        res.status(500).json({ message: "Unable to add product to cart." });
    }
});

// UPDATE PRODUCT QUANTITY
router.put("/update", authMiddleware, async (req, res) => {
    try {
        const { productId, quantity } = req.body;

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({ message: "Invalid quantity." });
        }

        const cart = await Cart.findOne({ user: req.user.userId });

        if (!cart) {
            return res.status(404).json({ message: "Cart not found." });
        }

        const item = cart.items.find(
            item => item.product.toString() === productId
        );

        if (!item) {
            return res.status(404).json({ message: "Product not found in cart." });
        }

        item.quantity = quantity;
        await cart.save();
        await cart.populate("items.product");

        res.status(200).json(cart);
    } catch (error) {
        console.error("Cart fetch error:", error);
        res.status(500).json({ message: "Unable to fetch cart." });
    }
});

// REMOVE PRODUCT FROM CART
router.delete("/remove/:productId", authMiddleware, async (req, res) => {
    try {
        const cart = await Cart.findOne({ user: req.user.userId });

        if (!cart) {
            return res.status(404).json({ message: "Cart not found." });
        }

        cart.items = cart.items.filter(
            item => item.product.toString() !== req.params.productId
        );

        await cart.save();
        await cart.populate("items.product");

        res.status(200).json(cart);
    } catch (error) {
        res.status(500).json({ message: "Unable to remove product." });
    }
});

module.exports = router;