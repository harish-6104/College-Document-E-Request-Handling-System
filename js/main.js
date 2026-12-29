/* ==========================================================================
   RGCET Document E-Request System - Main Shared UI Utilities & Notifications
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initButtonRipples();
  initToastContainer();
  checkLoginNotificationsToast();
});

// Toast Notification Engine
function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const iconMap = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  };

  toast.innerHTML = `
    <span class="toast-icon">${iconMap[type] || 'ℹ'}</span>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 4500);
}

function initToastContainer() {
  if (!document.getElementById('toastContainer')) {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
}

// Show unread notification toast after login
function checkLoginNotificationsToast() {
  const session = Storage.getSession();
  if (!session) return;

  const userId = session.role === 'student' ? session.user.registerNo : session.role;
  const unreadCount = Storage.getUnreadCount(userId);
  if (unreadCount > 0) {
    setTimeout(() => {
      showToast(`You have ${unreadCount} unread notification(s). Click the bell icon to view.`, 'info');
    }, 800);
  }
}

// Navbar & Notification Bell Initialization
function initNavbar() {
  const session = Storage.getSession();
  const navContainer = document.querySelector('.nav-auth-buttons');
  const navMenu = document.querySelector('.nav-menu');
  const mobileToggle = document.querySelector('.mobile-nav-toggle');

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      navMenu.classList.toggle('active');
    });
  }

  if (navContainer) {
    if (session && session.user) {
      const isStudent = session.role === 'student';
      const userId = isStudent ? session.user.registerNo : session.role;
      const displayName = isStudent ? session.user.fullName : (session.user.title || session.user.fullName || 'Administrator');
      const initial = displayName.charAt(0).toUpperCase();

      const unreadCount = Storage.getUnreadCount(userId);

      navContainer.innerHTML = `
        <button class="notif-bell-btn" onclick="openNotificationsModal('${userId}')" title="Notifications">
          🔔
          ${unreadCount > 0 ? `<span class="notif-badge-count">${unreadCount}</span>` : ''}
        </button>
        <div class="user-profile-badge">
          <div class="user-avatar">${initial}</div>
          <span class="user-name-text">${displayName}</span>
        </div>
        <button class="btn btn-outline btn-sm" onclick="Auth.logout()">Logout</button>
      `;
    } else {
      navContainer.innerHTML = ``;
    }
  }

  // Active Link Highlighter
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
    }
  });
}

// Notification Modal Handler
function openNotificationsModal(userId) {
  let modal = document.getElementById('globalNotifModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'globalNotifModal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-container">
        <div class="modal-header">
          <h3 class="modal-title">🔔 Application Notifications</h3>
          <button class="modal-close" onclick="closeModal('globalNotifModal')">✕</button>
        </div>
        <div class="modal-body" id="globalNotifBody"></div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="markAllNotificationsAsRead('${userId}')">Mark All Read</button>
          <button class="btn btn-primary" onclick="closeModal('globalNotifModal')">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const notifs = Storage.getNotifications(userId);
  const body = document.getElementById('globalNotifBody');
  if (body) {
    if (notifs.length === 0) {
      body.innerHTML = `
        <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
          No notifications at this time.
        </div>
      `;
    } else {
      body.innerHTML = notifs.map(n => `
        <div style="padding: 1rem; border-bottom: 1px solid var(--border-color); background: ${n.read ? '#ffffff' : '#eff6ff'}; border-left: 4px solid ${n.type === 'error' ? '#ef4444' : n.type === 'success' ? '#10b981' : '#2563eb'}; border-radius: var(--radius-sm); margin-bottom: 0.75rem;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
            <strong style="color: var(--primary-dark); font-size: 0.95rem;">${n.title}</strong>
            <span style="font-size: 0.75rem; color: var(--text-muted);">${new Date(n.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
          </div>
          <p style="font-size: 0.88rem; color: var(--text-main); margin: 0;">${n.message}</p>
        </div>
      `).join('');
    }
  }

  openModal('globalNotifModal');
}

function markAllNotificationsAsRead(userId) {
  Storage.markNotificationsRead(userId);
  showToast('Notifications marked as read.', 'success');
  closeModal('globalNotifModal');
  initNavbar(); // refresh badge count
}

// Button Ripple Effect
function initButtonRipples() {
  const buttons = document.querySelectorAll('.btn');
  buttons.forEach(button => {
    button.addEventListener('click', function (e) {
      const circle = document.createElement('span');
      const diameter = Math.max(button.clientWidth, button.clientHeight);
      const radius = diameter / 2;

      const rect = button.getBoundingClientRect();
      circle.style.width = circle.style.height = `${diameter}px`;
      circle.style.left = `${e.clientX - rect.left - radius}px`;
      circle.style.top = `${e.clientY - rect.top - radius}px`;
      circle.classList.add('ripple');

      const ripple = button.getElementsByClassName('ripple')[0];
      if (ripple) {
        ripple.remove();
      }

      button.appendChild(circle);
    });
  });
}

// Global Modal Utilities
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}
