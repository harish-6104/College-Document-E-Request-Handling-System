/* ==========================================================================
   RGCET Document E-Request System - PHP + MySQL API Data Access Layer
   Architecture: Two-Level Workflow (Department HOD -> Principal)
   Preserves exact existing method signatures so UI & workflows stay unchanged.
   ========================================================================== */

class StorageService {
  constructor() {
    this.apiBase = 'api';
    this._sessionCache = undefined;
  }

  _request(endpoint, method = 'GET', payload = null) {
    try {
      const xhr = new XMLHttpRequest();
      const url = `${this.apiBase}/${endpoint}`;
      xhr.open(method, url, false); // Same-origin synchronous call preserves UI/function signatures
      xhr.setRequestHeader('Accept', 'application/json');

      if (payload !== null) {
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.send(JSON.stringify(payload));
      } else {
        xhr.send(null);
      }

      if (xhr.status >= 200 && xhr.status < 500) {
        const text = xhr.responseText ? xhr.responseText.trim() : '';
        if (text.startsWith('{') || text.startsWith('[')) {
          return JSON.parse(text);
        }
      }

      console.error(`API error (${xhr.status}) for ${url}:`, xhr.responseText);
      return { success: false, message: 'Server returned an unexpected response.' };
    } catch (err) {
      console.error('PHP/MySQL API connection error:', err);
      return {
        success: false,
        message: 'Cannot reach PHP backend. Open via http://localhost/RGCET/ with XAMPP Apache & MySQL running.'
      };
    }
  }

  /* ---------------- USERS / PROFILE API ---------------- */
  updateUser(regNo, updateFields) {
    const res = this._request('auth.php?action=update_profile', 'POST', updateFields);
    if (res && res.success) {
      this._sessionCache = res.session || this._sessionCache;
      return res.user;
    }
    return null;
  }

  /* ---------------- REQUESTS API ---------------- */
  getRequests() {
    const res = this._request('requests.php?action=list', 'GET');
    return (res && res.success && Array.isArray(res.requests)) ? res.requests : [];
  }

  getRequestsByRegNo(regNo) {
    if (!regNo) return [];
    const encoded = encodeURIComponent(regNo.trim());
    const res = this._request(`requests.php?action=list&regNo=${encoded}`, 'GET');
    return (res && res.success && Array.isArray(res.requests)) ? res.requests : [];
  }

  getRequestById(id) {
    if (!id) return null;
    const encoded = encodeURIComponent(id.trim());
    const res = this._request(`requests.php?action=get&id=${encoded}`, 'GET');
    return (res && res.success) ? (res.request || null) : null;
  }

  createRequest(reqData) {
    const res = this._request('requests.php?action=create', 'POST', reqData);
    if (res && res.success && res.request) {
      return res.request;
    }
    throw new Error((res && res.message) || 'Failed to create request.');
  }

  // Level 1: HOD Verification & Forward
  hodVerifyAndForward(reqId, remarks = '') {
    const res = this._request('requests.php?action=hod_forward', 'POST', {
      id: reqId,
      remarks: remarks
    });
    if (res && res.success && res.request) {
      return res.request;
    }
    throw new Error((res && res.message) || 'Failed to forward request.');
  }

  officeVerifyAndForward(reqId, remarks) {
    return this.hodVerifyAndForward(reqId, remarks);
  }

  // Level 1: HOD Rejection
  hodReject(reqId, rejectionReason, remarks = '') {
    const res = this._request('requests.php?action=hod_reject', 'POST', {
      id: reqId,
      rejectionReason: rejectionReason,
      remarks: remarks
    });
    if (res && res.success && res.request) {
      return res.request;
    }
    throw new Error((res && res.message) || 'Failed to reject request.');
  }

  officeReject(reqId, rejectionReason, remarks) {
    return this.hodReject(reqId, rejectionReason, remarks);
  }

  // Level 2: Principal Approval
  principalApprove(reqId, remarks = '') {
    const res = this._request('requests.php?action=principal_approve', 'POST', {
      id: reqId,
      remarks: remarks
    });
    if (res && res.success && res.request) {
      return res.request;
    }
    throw new Error((res && res.message) || 'Failed to approve request.');
  }

  // Level 2: Principal Rejection
  principalReject(reqId, rejectionReason, remarks = '') {
    const res = this._request('requests.php?action=principal_reject', 'POST', {
      id: reqId,
      rejectionReason: rejectionReason,
      remarks: remarks
    });
    if (res && res.success && res.request) {
      return res.request;
    }
    throw new Error((res && res.message) || 'Failed to reject request.');
  }

  /* ---------------- NOTIFICATIONS API ---------------- */
  getNotifications(userId) {
    const query = userId ? `&userId=${encodeURIComponent(userId)}` : '';
    const res = this._request(`notifications.php?action=list${query}`, 'GET');
    return (res && res.success && Array.isArray(res.notifications)) ? res.notifications : [];
  }

  markNotificationsRead(userId) {
    this._request('notifications.php?action=mark_read', 'POST', { userId: userId });
  }

  getUnreadCount(userId) {
    if (!userId) return 0;
    const res = this._request(`notifications.php?action=unread_count&userId=${encodeURIComponent(userId)}`, 'GET');
    return (res && res.success) ? (res.count || 0) : 0;
  }

  /* ---------------- SESSION API (PHP Sessions) ---------------- */
  getSession() {
    if (this._sessionCache !== undefined) {
      return this._sessionCache;
    }
    const res = this._request('auth.php?action=session', 'GET');
    this._sessionCache = (res && res.success) ? (res.session || null) : null;
    return this._sessionCache;
  }

  setSession(sessionData) {
    this._sessionCache = sessionData;
  }

  clearSession() {
    this._request('auth.php?action=logout', 'POST');
    this._sessionCache = null;
  }
}

const Storage = new StorageService();
