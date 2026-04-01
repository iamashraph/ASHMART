// ASHMART POS - Promotion Model
// Discount Codes & Promotions Operations

const PromotionModel = {
  // Default promotions
  defaultPromotions: [
    {
      id: 1,
      code: 'WELCOME10',
      name: 'Welcome Discount',
      type: 'percentage',
      value: 10,
      minOrder: 100,
      maxDiscount: 50,
      usageLimit: 100,
      usedCount: 0,
      startDate: '2024-01-01',
      endDate: '2025-12-31',
      status: 'active'
    },
    {
      id: 2,
      code: 'SUMMER20',
      name: 'Summer Sale',
      type: 'percentage',
      value: 20,
      minOrder: 200,
      maxDiscount: 100,
      usageLimit: 50,
      usedCount: 0,
      startDate: '2024-06-01',
      endDate: '2025-08-31',
      status: 'active'
    },
    {
      id: 3,
      code: 'FREESHIP',
      name: 'Free Delivery',
      type: 'free_delivery',
      value: 0,
      minOrder: 300,
      maxDiscount: 0,
      usageLimit: null,
      usedCount: 0,
      startDate: '2024-01-01',
      endDate: '2025-12-31',
      status: 'active'
    }
  ],

  // Validate promotion code
  async validate(code, orderAmount) {
    try {
      const { data, error } = await supabaseClient
        .from('promotions')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('status', 'active')
        .single();
      
      if (error || !data) throw new Error('Invalid promotion code');
      return this.checkValidity(data, orderAmount);
    } catch (error) {
      const localPromos = JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
      const promo = localPromos.find(p => p.code === code.toUpperCase() && p.status === 'active');
      
      if (!promo) {
        return { valid: false, error: 'Invalid promotion code' };
      }
      return this.checkValidity(promo, orderAmount);
    }
  },

  // Check if promotion is valid
  checkValidity(promo, orderAmount) {
    const now = new Date();
    const startDate = new Date(promo.startDate);
    const endDate = new Date(promo.endDate);

    // Check date validity
    if (now < startDate) {
      return { valid: false, error: 'This promotion has not started yet' };
    }
    if (now > endDate) {
      return { valid: false, error: 'This promotion has expired' };
    }

    // Check usage limit
    if (promo.usageLimit && promo.usedCount >= promo.usageLimit) {
      return { valid: false, error: 'This promotion has reached its usage limit' };
    }

    // Check minimum order
    if (promo.minOrder && orderAmount < promo.minOrder) {
      return { 
        valid: false, 
        error: `Minimum order of GH₵ ${promo.minOrder.toFixed(2)} required` 
      };
    }

    // Calculate discount
    let discount = 0;
    let freeDelivery = false;

    if (promo.type === 'percentage') {
      discount = (orderAmount * promo.value) / 100;
      if (promo.maxDiscount) {
        discount = Math.min(discount, promo.maxDiscount);
      }
    } else if (promo.type === 'fixed') {
      discount = promo.value;
    } else if (promo.type === 'free_delivery') {
      freeDelivery = true;
    }

    return {
      valid: true,
      promotion: promo,
      discount: parseFloat(discount.toFixed(2)),
      freeDelivery,
      message: this.getSuccessMessage(promo, discount, freeDelivery)
    };
  },

  // Get success message
  getSuccessMessage(promo, discount, freeDelivery) {
    if (freeDelivery) {
      return `Free delivery applied!`;
    }
    if (promo.type === 'percentage') {
      return `${promo.value}% discount (GH₵ ${discount.toFixed(2)}) applied!`;
    }
    return `GH₵ ${discount.toFixed(2)} discount applied!`;
  },

  // Apply promotion (increment usage)
  async apply(code) {
    try {
      const { data, error } = await supabaseClient
        .from('promotions')
        .select('*')
        .eq('code', code.toUpperCase())
        .single();
      
      if (error || !data) throw new Error('Promotion not found');
      
      const { error: updateError } = await supabaseClient
        .from('promotions')
        .update({ usedCount: (data.usedCount || 0) + 1 })
        .eq('code', code.toUpperCase());
      
      if (updateError) throw updateError;
      return { success: true };
    } catch (error) {
      const localPromos = JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
      const index = localPromos.findIndex(p => p.code === code.toUpperCase());
      if (index !== -1) {
        localPromos[index].usedCount = (localPromos[index].usedCount || 0) + 1;
        localStorage.setItem('ashmartPromotions', JSON.stringify(localPromos));
        return { success: true };
      }
      return { success: false };
    }
  },

  // Get all promotions
  async getAll() {
    try {
      const { data, error } = await supabaseClient
        .from('promotions')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data.length > 0 ? data : this.defaultPromotions;
    } catch (error) {
      return JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
    }
  },

  // Get active promotions
  async getActive() {
    const now = new Date().toISOString().split('T')[0];
    
    try {
      const { data, error } = await supabaseClient
        .from('promotions')
        .select('*')
        .eq('status', 'active')
        .lte('startDate', now)
        .gte('endDate', now);
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localPromos = JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
      return localPromos.filter(p => {
        const now = new Date();
        return p.status === 'active' && 
               new Date(p.startDate) <= now && 
               new Date(p.endDate) >= now;
      });
    }
  },

  // Create promotion
  async create(promoData) {
    const newPromo = {
      ...promoData,
      code: promoData.code.toUpperCase(),
      usedCount: 0,
      created_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabaseClient
        .from('promotions')
        .insert([newPromo])
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, promotion: data };
    } catch (error) {
      const localPromos = JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
      newPromo.id = Date.now();
      localPromos.push(newPromo);
      localStorage.setItem('ashmartPromotions', JSON.stringify(localPromos));
      return { success: true, promotion: newPromo };
    }
  },

  // Update promotion
  async update(id, updates) {
    if (updates.code) {
      updates.code = updates.code.toUpperCase();
    }

    try {
      const { data, error } = await supabaseClient
        .from('promotions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, promotion: data };
    } catch (error) {
      const localPromos = JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
      const index = localPromos.findIndex(p => p.id === id);
      if (index !== -1) {
        localPromos[index] = { ...localPromos[index], ...updates };
        localStorage.setItem('ashmartPromotions', JSON.stringify(localPromos));
        return { success: true, promotion: localPromos[index] };
      }
      return { success: false, error: 'Promotion not found' };
    }
  },

  // Delete promotion
  async delete(id) {
    try {
      const { error } = await supabaseClient
        .from('promotions')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { success: true };
    } catch (error) {
      const localPromos = JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
      const filtered = localPromos.filter(p => p.id !== id);
      localStorage.setItem('ashmartPromotions', JSON.stringify(filtered));
      return { success: true };
    }
  },

  // Toggle promotion status
  async toggleStatus(id) {
    try {
      const { data, error } = await supabaseClient
        .from('promotions')
        .select('status')
        .eq('id', id)
        .single();
      
      if (error || !data) throw new Error('Promotion not found');
      
      const newStatus = data.status === 'active' ? 'inactive' : 'active';
      return this.update(id, { status: newStatus });
    } catch (error) {
      const localPromos = JSON.parse(localStorage.getItem('ashmartPromotions') || JSON.stringify(this.defaultPromotions));
      const index = localPromos.findIndex(p => p.id === id);
      if (index !== -1) {
        const newStatus = localPromos[index].status === 'active' ? 'inactive' : 'active';
        return this.update(id, { status: newStatus });
      }
      return { success: false, error: 'Promotion not found' };
    }
  }
};

// Export for use
window.PromotionModel = PromotionModel;
