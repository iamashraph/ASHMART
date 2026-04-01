// ASHMART POS - User Model
// User/Staff Database Operations

const UserModel = {
  // Default admin user
  defaultUsers: [
    {
      id: 1,
      username: 'admin',
      password: 'admin123',
      name: 'System Administrator',
      role: 'admin',
      email: 'admin@ashmart.com',
      phone: '+233 24 123 4567',
      status: 'active',
      created_at: '2024-01-01T00:00:00.000Z'
    }
  ],

  // Login user
  async login(username, password) {
    try {
      const { data, error } = await supabaseClient
        .from('users')
        .select('*')
        .eq('username', username)
        .eq('password', password)
        .eq('status', 'active')
        .single();
      
      if (error || !data) throw new Error('Invalid credentials');
      
      // Remove password from returned data
      const { password: _, ...userData } = data;
      return { success: true, user: userData };
    } catch (error) {
      // Try local authentication
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      const user = localUsers.find(u => u.username === username && u.password === password && u.status === 'active');
      
      if (user) {
        const { password: _, ...userData } = user;
        return { success: true, user: userData };
      }
      return { success: false, error: 'Invalid credentials' };
    }
  },

  // Get all users
  async getAll() {
    try {
      const { data, error } = await supabaseClient
        .from('users')
        .select('id, username, name, role, email, phone, status, created_at')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      return localUsers.map(({ password, ...u }) => u);
    }
  },

  // Get user by ID
  async getById(id) {
    try {
      const { data, error } = await supabaseClient
        .from('users')
        .select('id, username, name, role, email, phone, status, created_at')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      const user = localUsers.find(u => u.id === id);
      if (user) {
        const { password, ...userData } = user;
        return userData;
      }
      return null;
    }
  },

  // Create new user
  async create(userData) {
    const newUser = {
      ...userData,
      status: 'active',
      created_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabaseClient
        .from('users')
        .insert([newUser])
        .select()
        .single();
      
      if (error) throw error;
      const { password: _, ...userInfo } = data;
      return { success: true, user: userInfo };
    } catch (error) {
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      newUser.id = Date.now();
      localUsers.push(newUser);
      localStorage.setItem('ashmartUsers', JSON.stringify(localUsers));
      const { password: _, ...userInfo } = newUser;
      return { success: true, user: userInfo };
    }
  },

  // Update user
  async update(id, updates) {
    try {
      const { data, error } = await supabaseClient
        .from('users')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      const { password: _, ...userInfo } = data;
      return { success: true, user: userInfo };
    } catch (error) {
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      const index = localUsers.findIndex(u => u.id === id);
      if (index !== -1) {
        localUsers[index] = { ...localUsers[index], ...updates };
        localStorage.setItem('ashmartUsers', JSON.stringify(localUsers));
        const { password: _, ...userInfo } = localUsers[index];
        return { success: true, user: userInfo };
      }
      return { success: false, error: 'User not found' };
    }
  },

  // Delete user
  async delete(id) {
    try {
      const { error } = await supabaseClient
        .from('users')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { success: true };
    } catch (error) {
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      const filtered = localUsers.filter(u => u.id !== id);
      localStorage.setItem('ashmartUsers', JSON.stringify(filtered));
      return { success: true };
    }
  },

  // Change password
  async changePassword(id, currentPassword, newPassword) {
    try {
      // Verify current password
      const { data, error } = await supabaseClient
        .from('users')
        .select('password')
        .eq('id', id)
        .single();
      
      if (error || data.password !== currentPassword) {
        return { success: false, error: 'Current password is incorrect' };
      }
      
      // Update password
      const { error: updateError } = await supabaseClient
        .from('users')
        .update({ password: newPassword })
        .eq('id', id);
      
      if (updateError) throw updateError;
      return { success: true };
    } catch (error) {
      // Local password change
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      const index = localUsers.findIndex(u => u.id === id);
      
      if (index !== -1 && localUsers[index].password === currentPassword) {
        localUsers[index].password = newPassword;
        localStorage.setItem('ashmartUsers', JSON.stringify(localUsers));
        return { success: true };
      }
      return { success: false, error: 'Current password is incorrect' };
    }
  },

  // Update user status
  async updateStatus(id, status) {
    return this.update(id, { status });
  },

  // Get users by role
  async getByRole(role) {
    try {
      const { data, error } = await supabaseClient
        .from('users')
        .select('id, username, name, role, email, phone, status, created_at')
        .eq('role', role)
        .eq('status', 'active');
      
      if (error) throw error;
      return data;
    } catch (error) {
      const localUsers = JSON.parse(localStorage.getItem('ashmartUsers') || JSON.stringify(this.defaultUsers));
      return localUsers
        .filter(u => u.role === role && u.status === 'active')
        .map(({ password, ...u }) => u);
    }
  },

  // Get staff list (non-admin users)
  async getStaff() {
    return this.getByRole('staff');
  }
};

// Export for use
window.UserModel = UserModel;
