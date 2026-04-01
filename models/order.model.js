// ASHMART POS - Order Model
// Order Database Operations

const OrderModel = {
  // Generate order ID
  generateOrderId() {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ASM-${dateStr}-${random}`;
  },

  // Calculate order totals
  calculateTotals(items, deliveryFee = 0, discount = 0) {
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const tax = subtotal * ASHMART_CONFIG.app.taxRate;
    const total = subtotal + tax + deliveryFee - discount;
    
    return {
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      deliveryFee: parseFloat(deliveryFee.toFixed(2)),
      discount: parseFloat(discount.toFixed(2)),
      total: parseFloat(total.toFixed(2))
    };
  },

  // Create new order
  async create(orderData) {
    const order = {
      id: this.generateOrderId(),
      items: orderData.items,
      customer: orderData.customer,
      payment: orderData.payment,
      delivery: orderData.delivery,
      totals: this.calculateTotals(
        orderData.items,
        orderData.delivery?.fee || 0,
        orderData.discount || 0
      ),
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .insert([order])
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data: order };
    } catch (error) {
      console.log('Local order creation:', error.message);
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      localOrders.push(order);
      localStorage.setItem('ashmartOrders', JSON.stringify(localOrders));
      return { success: true, data: order };
    }
  },

  // Get all orders
  async getAll() {
    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      return JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
    }
  },

  // Get order by ID
  async getById(id) {
    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      return localOrders.find(o => o.id === id);
    }
  },

  // Update order status
  async updateStatus(id, status) {
    const updates = {
      status,
      updated_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      const index = localOrders.findIndex(o => o.id === id);
      if (index !== -1) {
        localOrders[index] = { ...localOrders[index], ...updates };
        localStorage.setItem('ashmartOrders', JSON.stringify(localOrders));
        return { success: true, data: localOrders[index] };
      }
      return { success: false, error };
    }
  },

  // Get orders by status
  async getByStatus(status) {
    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .eq('status', status)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      return localOrders.filter(o => o.status === status);
    }
  },

  // Get orders by date range
  async getByDateRange(startDate, endDate) {
    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      return localOrders.filter(o => {
        const orderDate = new Date(o.created_at);
        return orderDate >= new Date(startDate) && orderDate <= new Date(endDate);
      });
    }
  },

  // Get daily sales
  async getDailySales(date = new Date()) {
    const startOfDay = new Date(date).setHours(0, 0, 0, 0);
    const endOfDay = new Date(date).setHours(23, 59, 59, 999);
    
    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .eq('status', 'completed')
        .gte('created_at', new Date(startOfDay).toISOString())
        .lte('created_at', new Date(endOfDay).toISOString());
      
      if (error) throw error;
      return this.calculateSalesData(data);
    } catch (error) {
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      const dayOrders = localOrders.filter(o => {
        const orderDate = new Date(o.created_at);
        return orderDate >= startOfDay && orderDate <= endOfDay && o.status === 'completed';
      });
      return this.calculateSalesData(dayOrders);
    }
  },

  // Calculate sales data
  calculateSalesData(orders) {
    const totalSales = orders.reduce((sum, o) => sum + o.totals.total, 0);
    const totalOrders = orders.length;
    const totalItems = orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0);
    
    const paymentMethods = orders.reduce((acc, o) => {
      acc[o.payment.method] = (acc[o.payment.method] || 0) + 1;
      return acc;
    }, {});

    return {
      totalSales: parseFloat(totalSales.toFixed(2)),
      totalOrders,
      totalItems,
      paymentMethods,
      averageOrder: totalOrders > 0 ? parseFloat((totalSales / totalOrders).toFixed(2)) : 0
    };
  },

  // Get recent orders
  async getRecent(limit = 10) {
    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      return localOrders.slice(0, limit);
    }
  },

  // Cancel order
  async cancel(id, reason = '') {
    return this.updateStatus(id, 'cancelled');
  },

  // Get weekly stats
  async getWeeklyStats() {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    try {
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*')
        .eq('status', 'completed')
        .gte('created_at', weekAgo.toISOString());
      
      if (error) throw error;
      return this.calculateSalesData(data);
    } catch (error) {
      const localOrders = JSON.parse(localStorage.getItem('ashmartOrders') || '[]');
      const weekOrders = localOrders.filter(o => {
        const orderDate = new Date(o.created_at);
        return orderDate >= weekAgo && o.status === 'completed';
      });
      return this.calculateSalesData(weekOrders);
    }
  }
};

// Export for use
window.OrderModel = OrderModel;
