const mongoose = require('mongoose');

const salesHistorySchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true
  },
  quantitySold: {
    type: Number,
    required: true,
    min: 1
  },
  saleDate: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  }
}, { timestamps: true });

module.exports = mongoose.model('SalesHistory', salesHistorySchema);
