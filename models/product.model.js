// ASHMART POS - Product Model
// Product Database Operations

const ProductModel = {
  // Default products data
  defaultProducts: [
    {id:1, name:"Organic Avocados", category:"food", price:18.50, stock:45, img:"https://images.unsplash.com/photo-1519162808019-7de1683fa2ad?w=400&q=80", badge:"Organic", desc:"Creamy Hass avocados, freshly sourced from local farms.", rating:5, sku:"FOOD001"},
    {id:2, name:"Summer Floral Dress", category:"fashion", price:249.99, stock:12, img:"https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&q=80", badge:"New", desc:"A stunning floral dress with breathable cotton blend.", rating:5, sku:"FASH001"},
    {id:3, name:"Wireless Headphones", category:"electronics", price:399.00, stock:28, img:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80", badge:"Hot", desc:"Premium noise-cancelling wireless headphones.", rating:5, sku:"ELEC001"},
    {id:4, name:"Sourdough Loaf", category:"food", price:22.00, stock:60, img:"https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=400&q=80", desc:"Artisan slow-fermented sourdough baked fresh daily.", rating:4, sku:"FOOD002"},
    {id:5, name:"Linen Maxi Dress", category:"fashion", price:189.00, stock:8, img:"https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=400&q=80", badge:"Sale", desc:"Elegant linen maxi dress in natural earth tones.", rating:5, sku:"FASH002"},
    {id:6, name:"Smart Watch Pro", category:"electronics", price:650.00, stock:15, img:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80", badge:"New", desc:"Advanced fitness smartwatch with GPS.", rating:5, sku:"ELEC002"},
    {id:7, name:"Bamboo Kitchen Set", category:"home", price:85.00, stock:35, img:"https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80", desc:"Eco-friendly bamboo utensil set.", rating:4, sku:"HOME001"},
    {id:8, name:"Mixed Berry Box", category:"food", price:35.00, stock:40, img:"https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=400&q=80", badge:"Fresh", desc:"Hand-picked strawberries, blueberries and raspberries.", rating:5, sku:"FOOD003"},
    {id:9, name:"Silk Evening Gown", category:"fashion", price:420.00, stock:5, img:"https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=400&q=80", badge:"Premium", desc:"Floor-length silk evening gown.", rating:5, sku:"FASH003"},
    {id:10, name:"4K Webcam", category:"electronics", price:280.00, stock:22, img:"https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400&q=80", desc:"Ultra-clear 4K webcam with auto-focus.", rating:4, sku:"ELEC003"},
    {id:11, name:"Scented Candle Set", category:"home", price:65.00, stock:50, img:"https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400&q=80", desc:"Luxury hand-poured soy candles.", rating:5, sku:"HOME002"},
    {id:12, name:"Tropical Juice Pack", category:"food", price:28.00, stock:55, img:"https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80", badge:"Natural", desc:"Cold-pressed tropical fruit juices.", rating:4, sku:"FOOD004"}
  ],

  // Get all products
  async getAll() {
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .order('id');
      
      if (error) throw error;
      return data.length > 0 ? data : this.defaultProducts;
    } catch (error) {
      console.log('Using default products:', error.message);
      return this.defaultProducts;
    }
  },

  // Get product by ID
  async getById(id) {
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      return this.defaultProducts.find(p => p.id === id);
    }
  },

  // Get products by category
  async getByCategory(category) {
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .eq('category', category)
        .order('id');
      
      if (error) throw error;
      return data;
    } catch (error) {
      return this.defaultProducts.filter(p => p.category === category);
    }
  },

  // Search products
  async search(query) {
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .ilike('name', `%${query}%`);
      
      if (error) throw error;
      return data;
    } catch (error) {
      return this.defaultProducts.filter(p => 
        p.name.toLowerCase().includes(query.toLowerCase())
      );
    }
  },

  // Add new product
  async create(product) {
    const newProduct = {
      ...product,
      created_at: new Date().toISOString()
    };
    
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .insert([newProduct])
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.log('Local product creation:', error.message);
      const localProducts = JSON.parse(localStorage.getItem('ashmartProducts') || '[]');
      newProduct.id = Date.now();
      localProducts.push(newProduct);
      localStorage.setItem('ashmartProducts', JSON.stringify(localProducts));
      return { success: true, data: newProduct };
    }
  },

  // Update product
  async update(id, updates) {
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      const localProducts = JSON.parse(localStorage.getItem('ashmartProducts') || '[]');
      const index = localProducts.findIndex(p => p.id === id);
      if (index !== -1) {
        localProducts[index] = { ...localProducts[index], ...updates };
        localStorage.setItem('ashmartProducts', JSON.stringify(localProducts));
        return { success: true, data: localProducts[index] };
      }
      return { success: false, error };
    }
  },

  // Delete product
  async delete(id) {
    try {
      const { error } = await supabaseClient
        .from('products')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { success: true };
    } catch (error) {
      const localProducts = JSON.parse(localStorage.getItem('ashmartProducts') || '[]');
      const filtered = localProducts.filter(p => p.id !== id);
      localStorage.setItem('ashmartProducts', JSON.stringify(filtered));
      return { success: true };
    }
  },

  // Update stock
  async updateStock(id, quantity) {
    return this.update(id, { stock: quantity });
  },

  // Get low stock products
  async getLowStock(threshold = 10) {
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .lt('stock', threshold)
        .order('stock');
      
      if (error) throw error;
      return data;
    } catch (error) {
      return this.defaultProducts.filter(p => p.stock < threshold);
    }
  }
};

// Export for use
window.ProductModel = ProductModel;
