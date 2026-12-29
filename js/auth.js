/* ==========================================================================
   RGCET Document E-Request System - Authentication & Multi-Role Session Module
   Backed by PHP Sessions + MySQL (via api/auth.php)
   Roles: Student, Department HOD (Level 1), Principal (Level 2)
   ========================================================================== */

const Auth = {
  // Register Student
  register(formData) {
    const res = Storage._request('auth.php?action=register', 'POST', formData);
    return res || { success: false, message: 'Registration failed.' };
  },

  // Student Login
  loginStudent(registerNo, password) {
    const res = Storage._request('auth.php?action=login_student', 'POST', {
      registerNo: registerNo,
      password: password
    });
    if (res && res.success && res.session) {
      Storage.setSession(res.session);
    }
    return res || { success: false, message: 'Login failed.' };
  },

  // Multi-Role Admin Login (Department HOD vs Principal)
  loginAdmin(username, password) {
    const res = Storage._request('auth.php?action=login_admin', 'POST', {
      username: username,
      password: password
    });
    if (res && res.success && res.session) {
      Storage.setSession(res.session);
    }
    return res || { success: false, message: 'Invalid HOD or Principal credentials.' };
  },

  // Logout
  logout() {
    Storage.clearSession();
    window.location.href = 'login.html';
  },

  // Get Active Session
  getCurrentUser() {
    return Storage.getSession();
  },

  // Route Protection Guard (Handles legacy sessions smoothly)
  requireAuth(requiredRole = 'student') {
    const session = this.getCurrentUser();
    if (!session) {
      if (requiredRole === 'principal_admin') {
        window.location.href = 'principal-login.html';
      } else if (requiredRole === 'hod_admin' || requiredRole === 'office_admin' || requiredRole === 'admin') {
        window.location.href = 'hod-login.html';
      } else {
        window.location.href = 'login.html';
      }
      return null;
    }

    // Student guard
    if (requiredRole === 'student' && session.role !== 'student') {
      if (session.role === 'principal_admin') window.location.href = 'principal-dashboard.html';
      else window.location.href = 'admin-dashboard.html';
      return null;
    }

    // HOD / Admin guard (Accepts hod_admin, office_admin, admin)
    if (requiredRole === 'hod_admin' || requiredRole === 'office_admin') {
      if (session.role === 'principal_admin') {
        window.location.href = 'principal-dashboard.html';
        return null;
      }
      if (session.role === 'student') {
        window.location.href = 'dashboard.html';
        return null;
      }
      return session;
    }

    // Principal guard
    if (requiredRole === 'principal_admin') {
      if (session.role === 'hod_admin' || session.role === 'office_admin' || session.role === 'admin') {
        window.location.href = 'admin-dashboard.html';
        return null;
      }
      if (session.role === 'student') {
        window.location.href = 'dashboard.html';
        return null;
      }
      return session;
    }

    return session;
  }
};
