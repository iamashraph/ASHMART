// ASHMART POS - Models Index
// Export all models for easy import

// Models are available globally
// ProductModel, OrderModel, UserModel, ShiftModel, PromotionModel

// Re-export for ES modules (if needed)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    ProductModel: window.ProductModel,
    OrderModel: window.OrderModel,
    UserModel: window.UserModel,
    ShiftModel: window.ShiftModel,
    PromotionModel: window.PromotionModel
  };
}

console.log('ASHMART Models loaded');
