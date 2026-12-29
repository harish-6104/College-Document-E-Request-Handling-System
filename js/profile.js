/* ==========================================================================
   RGCET Document E-Request System - Student Profile Module
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const session = Auth.requireAuth('student');
  if (!session) return;

  loadProfile(session.user);
  initProfileForm(session.user);
});

function loadProfile(user) {
  document.getElementById('profileName').value = user.fullName;
  document.getElementById('profileRegNo').value = user.registerNo;
  document.getElementById('profileEmail').value = user.email;
  document.getElementById('profileMobile').value = user.mobile;
  document.getElementById('profileDept').value = user.department || 'Computer Science & Engineering';
  document.getElementById('profileBatch').value = user.batch || '2020-2024';

  const avatarCircle = document.getElementById('profileAvatarLetter');
  if (avatarCircle) {
    avatarCircle.textContent = user.fullName.charAt(0).toUpperCase();
  }

  const profileHeaderName = document.getElementById('profileHeaderName');
  if (profileHeaderName) {
    profileHeaderName.textContent = user.fullName;
  }
}

function initProfileForm(user) {
  const form = document.getElementById('profileEditForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const email = document.getElementById('profileEmail').value.trim();
    const mobile = document.getElementById('profileMobile').value.trim();
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;

    if (!email || !mobile) {
      showToast('Email and Mobile Number are required.', 'error');
      return;
    }

    const updates = { email, mobile };

    if (newPassword) {
      if (newPassword.length < 8) {
        showToast('New Password must be at least 8 characters.', 'error');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        showToast('New passwords do not match.', 'error');
        return;
      }
      updates.password = newPassword;
    }

    const updatedUser = Storage.updateUser(user.registerNo, updates);
    if (updatedUser) {
      showToast('Profile updated successfully!', 'success');
      document.getElementById('newPassword').value = '';
      document.getElementById('confirmNewPassword').value = '';
    } else {
      showToast('Failed to update profile.', 'error');
    }
  });
}
