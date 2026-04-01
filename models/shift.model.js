// ASHMART POS - Shift Model
// Staff Shift Tracking Operations

const ShiftModel = {
  // Get current shift for user
  async getCurrentShift(userId) {
    try {
      const { data, error } = await supabaseClient
        .from('shifts')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      return localShifts.find(s => s.user_id === userId && s.status === 'active');
    }
  },

  // Start a new shift
  async startShift(userId, userName) {
    // Check if user already has active shift
    const currentShift = await this.getCurrentShift(userId);
    if (currentShift) {
      return { success: false, error: 'You already have an active shift' };
    }

    const shift = {
      id: `SHIFT-${Date.now()}`,
      user_id: userId,
      user_name: userName,
      start_time: new Date().toISOString(),
      end_time: null,
      status: 'active',
      cash_start: 0,
      cash_end: 0,
      orders_count: 0,
      sales_total: 0,
      notes: ''
    };

    try {
      const { data, error } = await supabaseClient
        .from('shifts')
        .insert([shift])
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, shift: data };
    } catch (error) {
      const localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      localShifts.push(shift);
      localStorage.setItem('ashmartShifts', JSON.stringify(localShifts));
      return { success: true, shift };
    }
  },

  // End a shift
  async endShift(userId, cashEnd, notes = '') {
    const currentShift = await this.getCurrentShift(userId);
    if (!currentShift) {
      return { success: false, error: 'No active shift found' };
    }

    const updates = {
      end_time: new Date().toISOString(),
      status: 'closed',
      cash_end: cashEnd,
      notes: notes
    };

    try {
      const { data, error } = await supabaseClient
        .from('shifts')
        .update(updates)
        .eq('id', currentShift.id)
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, shift: data };
    } catch (error) {
      const localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      const index = localShifts.findIndex(s => s.id === currentShift.id);
      if (index !== -1) {
        localShifts[index] = { ...localShifts[index], ...updates };
        localStorage.setItem('ashmartShifts', JSON.stringify(localShifts));
        return { success: true, shift: localShifts[index] };
      }
      return { success: false, error: 'Shift not found' };
    }
  },

  // Get shift history
  async getHistory(userId = null, limit = 50) {
    try {
      let query = supabaseClient
        .from('shifts')
        .select('*')
        .order('start_time', { ascending: false })
        .limit(limit);
      
      if (userId) {
        query = query.eq('user_id', userId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    } catch (error) {
      let localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      if (userId) {
        localShifts = localShifts.filter(s => s.user_id === userId);
      }
      return localShifts.slice(0, limit);
    }
  },

  // Get all active shifts
  async getActiveShifts() {
    try {
      const { data, error } = await supabaseClient
        .from('shifts')
        .select('*')
        .eq('status', 'active')
        .order('start_time', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      return localShifts.filter(s => s.status === 'active');
    }
  },

  // Update shift sales
  async updateShiftSales(userId, orderAmount) {
    const currentShift = await this.getCurrentShift(userId);
    if (!currentShift) return;

    const updates = {
      orders_count: (currentShift.orders_count || 0) + 1,
      sales_total: (currentShift.sales_total || 0) + orderAmount
    };

    try {
      await supabaseClient
        .from('shifts')
        .update(updates)
        .eq('id', currentShift.id);
    } catch (error) {
      const localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      const index = localShifts.findIndex(s => s.id === currentShift.id);
      if (index !== -1) {
        localShifts[index] = { ...localShifts[index], ...updates };
        localStorage.setItem('ashmartShifts', JSON.stringify(localShifts));
      }
    }
  },

  // Get shift by ID
  async getById(id) {
    try {
      const { data, error } = await supabaseClient
        .from('shifts')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      return localShifts.find(s => s.id === id);
    }
  },

  // Calculate shift duration
  calculateDuration(shift) {
    if (!shift.end_time) {
      return this.formatDuration(Date.now() - new Date(shift.start_time).getTime());
    }
    const duration = new Date(shift.end_time).getTime() - new Date(shift.start_time).getTime();
    return this.formatDuration(duration);
  },

  // Format duration
  formatDuration(ms) {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  },

  // Get today's shifts summary
  async getTodaySummary() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    try {
      const { data, error } = await supabaseClient
        .from('shifts')
        .select('*')
        .gte('start_time', today.toISOString())
        .lt('start_time', tomorrow.toISOString());
      
      if (error) throw error;
      return this.calculateSummary(data);
    } catch (error) {
      const localShifts = JSON.parse(localStorage.getItem('ashmartShifts') || '[]');
      const todayShifts = localShifts.filter(s => {
        const shiftDate = new Date(s.start_time);
        return shiftDate >= today && shiftDate < tomorrow;
      });
      return this.calculateSummary(todayShifts);
    }
  },

  // Calculate summary
  calculateSummary(shifts) {
    const active = shifts.filter(s => s.status === 'active').length;
    const closed = shifts.filter(s => s.status === 'closed').length;
    const totalSales = shifts.reduce((sum, s) => sum + (s.sales_total || 0), 0);
    const totalOrders = shifts.reduce((sum, s) => sum + (s.orders_count || 0), 0);

    return {
      activeShifts: active,
      closedShifts: closed,
      totalSales: parseFloat(totalSales.toFixed(2)),
      totalOrders
    };
  }
};

// Export for use
window.ShiftModel = ShiftModel;
