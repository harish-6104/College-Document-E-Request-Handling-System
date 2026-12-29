# 🎓 RGCET Document E-Request Handling System

<p align="center">
  <strong>A modern, paperless web portal for requesting, verifying, approving, and tracking academic documents at Rajiv Gandhi College of Engineering and Technology (RGCET), Puducherry.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/PHP-777BB4?style=for-the-badge&logo=php&logoColor=white" alt="PHP" />
  <img src="https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/XAMPP-FB7A24?style=for-the-badge&logo=xampp&logoColor=white" alt="XAMPP" />
</p>

---

## 📌 Table of Contents

- [About the Project](#-about-the-project)
- [Approval Workflow](#-approval-workflow)
- [Key Features](#-key-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [API Endpoints](#-api-endpoints)
- [Installation & Setup (XAMPP)](#-installation--setup-xampp)
- [Demo Login Credentials](#-demo-login-credentials)
- [Security Features](#-security-features)
- [Future Enhancements](#-future-enhancements)
- [Author & Repository](#-author--repository)

---

## 📖 About the Project

The **RGCET Document E-Request Handling System** replaces slow, manual, paper-based college certificate applications with a fast, transparent, two-level digital workflow. Pass-out and current students can apply for academic documents online from anywhere, receive real-time notifications, and track every approval stage using a unique Request ID (e.g., `REQ1001`).

### Supported Academic Documents
- **Marksheet (Semester Wise)**
- **Provisional Certificate**
- **Consolidated Marksheet**
- **Degree Certificate Transcript**
- **Transfer Certificate (TC)**
- **Conduct & Character Certificate**

### Delivery Options
- **Collect in College Counter**
- **Postal Service (Courier)** with full delivery address capture

---

## 🔄 Approval Workflow

Every student document application follows a structured **two-level digital approval pipeline**:

```mermaid
flowchart LR
    A["👤 Student<br/>Submits Request"] --> B["📋 Level 1: Department HOD<br/>Verifies Academic Records"]
    B -->|Verified & Forwarded| C["👑 Level 2: Principal<br/>Final Approval & Seal"]
    B -->|Rejected with Reason| R1["❌ Rejected by HOD<br/>Student Notified"]
    C -->|Approved| D["✅ Document Ready<br/>Collection / Postal Dispatch"]
    C -->|Rejected with Reason| R2["❌ Rejected by Principal<br/>Student Notified"]
```

1. **Request Submitted:** Student logs in, chooses the document type, copies, reason, and delivery method. A unique Request ID (`REQ1001`, `REQ1002`, ...) is generated automatically.
2. **Level 1 — Department HOD Verification:** Reviews student records and fee/lab clearance, adds remarks, and either **forwards** to the Principal or **rejects** with a mandatory reason.
3. **Level 2 — Principal Approval:** Reviews HOD-verified applications, grants **final approval** (marking the request as `Document Ready`), or **rejects** with a mandatory reason.
4. **Live Timeline & Notifications:** Every transition updates the step-by-step timeline and sends an instant notification to the student.

---

## ✨ Key Features

### 👨‍🎓 Student Portal
- Self-registration with Register Number, Department, Batch, Email, and Mobile validation
- Secure login backed by PHP sessions and bcrypt password hashing
- Dashboard with live request counters (`Total`, `Pending`, `Approved`, `Rejected`)
- Online document request form with auto-filled student identification details
- Conditional postal address input when selecting **Postal Service** delivery
- **My Requests** page with search, status filters, live step-by-step timeline modal, and rejection reasons
- Profile management (update email, mobile number, and password)
- In-app notifications with unread badge counter

### 📋 Department HOD Portal (Level 1)
- Dedicated login portal (`hod-login.html`)
- Queue metrics: `Total Requests`, `Pending HOD Verification`, `Forwarded to Principal`, `HOD Rejected`
- Multi-filter search toolbar (Name / Register No / Request ID, Department, Document Type, Status, Date)
- Verify & Forward modal with internal HOD remarks visible to both Principal and Student
- Reject modal requiring a mandatory rejection reason
- Full application details and step timeline viewer

### 👑 Principal Portal (Level 2)
- Dedicated executive login portal (`principal-login.html`)
- Shows only applications verified & forwarded by Department HODs (plus processed history)
- Executive metrics: `Pending Approval`, `Approved`, `Rejected`, `Total Processed`
- Multi-filter search toolbar and HOD remarks preview directly in the table
- Final Approve / Reject actions with remarks and automatic student notification

---

## 📸 Screenshots

### 🏠 Home & Authentication Portals
| Home Page | Student Login |
| :---: | :---: |
| ![Home Page](screenshots/home.png) | ![Student Login](screenshots/student-login.png) |

| Student Registration | HOD & Principal Login |
| :---: | :---: |
| ![Student Registration](screenshots/student-register.png) | ![HOD Login](screenshots/hod-login.png) |

### 👨‍🎓 Student Portal
| Student Dashboard | Request Document Form |
| :---: | :---: |
| ![Student Dashboard](screenshots/student-dashboard.png) | ![Request Document](screenshots/request-document.png) |

| My Requests & Live Timeline | Student Profile |
| :---: | :---: |
| ![My Requests](screenshots/my-requests.png) | ![Student Profile](screenshots/student-profile.png) |

### 🏛️ Administration Portals
| Department HOD Dashboard (Level 1) | Principal Approval Dashboard (Level 2) |
| :---: | :---: |
| ![HOD Dashboard](screenshots/hod-dashboard.png) | ![Principal Dashboard](screenshots/principal-dashboard.png) |

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3 (Custom Responsive Design + Animations), Vanilla JavaScript |
| **Backend** | PHP (PDO with Prepared Statements, PHP Sessions, JSON REST APIs) |
| **Database** | MySQL (`rgcet_erequest`) with `utf8mb4` encoding & foreign key constraints |
| **Server Environment** | Apache & MySQL via XAMPP |
| **Security** | `password_hash()` / `password_verify()` (bcrypt), Role-Based Route Guards |

---

## 📁 Project Structure

```text
RGCET/
├── api/
│   ├── auth.php                 # Registration, student/staff login, profile update, logout
│   ├── notifications.php        # Fetch notifications, unread count, mark as read
│   └── requests.php             # Create, list, get, HOD forward/reject, Principal approve/reject
├── config/
│   └── db.php                   # PDO MySQL connection, auto schema creation & seed data
├── css/
│   ├── animations.css           # Slide/fade UI animations
│   ├── responsive.css           # Mobile & tablet responsive breakpoints
│   └── style.css                # Core theme, layout, cards, tables, modals & timelines
├── images/
│   └── college-bg.svg           # Background illustration
├── js/
│   ├── admin.js                 # HOD dashboard logic, filters & modals
│   ├── auth.js                  # Authentication & multi-role route guard
│   ├── dashboard.js             # Student dashboard stats & recent requests
│   ├── main.js                  # Navbar, mobile menu, modals, toast & notifications
│   ├── principal.js             # Principal dashboard logic, filters & modals
│   ├── profile.js               # Student profile view & update
│   ├── request.js               # New document request submission
│   ├── requests.js              # My Requests list, filters & timeline modal
│   └── storage.js               # Synchronous API data-access layer
├── screenshots/                 # Project screenshots for README documentation
├── database.sql                 # Complete MySQL schema & sample seed data
├── index.html                   # Landing page
├── register.html                # Student registration page
├── login.html                   # Student login page
├── dashboard.html               # Student dashboard
├── request.html                 # Document request submission page
├── requests.html                # Student request tracking page
├── profile.html                 # Student profile page
├── hod-login.html               # Department HOD login portal
├── admin-login.html             # Admin/HOD login portal
├── admin-dashboard.html         # Department HOD verification dashboard
├── principal-login.html         # Principal login portal
└── principal-dashboard.html     # Principal approval dashboard
```

---

## 🗄️ Database Schema

Database Name: **`rgcet_erequest`**

| Table | Purpose |
| :--- | :--- |
| `users` | Stores students, Department HOD/Admin, and Principal accounts (`role`: `student`, `hod_admin`, `principal_admin`) |
| `document_requests` | Stores all student document applications, delivery details, status, remarks, and rejection reasons |
| `request_timeline` | Stores step-by-step approval workflow events linked via foreign key (`ON DELETE CASCADE`) |
| `notifications` | Stores user-specific application status notifications and read states |

---

## 🔌 API Endpoints

### Authentication (`api/auth.php`)
| Action | Method | Description |
| :--- | :---: | :--- |
| `?action=session` | `GET` | Returns active PHP session |
| `?action=register` | `POST` | Registers a new student account |
| `?action=login_student` | `POST` | Authenticates student via Register No & password |
| `?action=login_admin` | `POST` | Authenticates HOD or Principal account |
| `?action=update_profile` | `POST` | Updates student email, mobile, or password |
| `?action=logout` | `POST` | Destroys current session |

### Document Requests (`api/requests.php`)
| Action | Method | Description |
| :--- | :---: | :--- |
| `?action=list` | `GET` | Lists all requests (optional `&regNo=` filter) |
| `?action=get&id=REQ1001` | `GET` | Fetches single request with timeline |
| `?action=create` | `POST` | Creates a new document request |
| `?action=hod_forward` | `POST` | HOD verifies & forwards request to Principal |
| `?action=hod_reject` | `POST` | HOD rejects request with mandatory reason |
| `?action=principal_approve` | `POST` | Principal approves request (`Document Ready`) |
| `?action=principal_reject` | `POST` | Principal rejects request with mandatory reason |

### Notifications (`api/notifications.php`)
| Action | Method | Description |
| :--- | :---: | :--- |
| `?action=list&userId=...` | `GET` | Lists notifications for a student |
| `?action=unread_count&userId=...` | `GET` | Returns unread notification count |
| `?action=mark_read` | `POST` | Marks user notifications as read |

---

## 🚀 Installation & Setup (XAMPP)

1. **Clone the repository** into your XAMPP `htdocs` folder:
   ```bash
   cd C:\xampp\htdocs
   git clone https://github.com/harish-6104/College-Document-E-Request-Handling-System.git RGCET
   ```

2. **Start Apache & MySQL** from the **XAMPP Control Panel**.

3. **Import the database (optional — auto-initializes on first run!):**
   - Open `http://localhost/phpmyadmin`
   - Import [`database.sql`](database.sql)
   - *Note:* Even if you skip manual import, [`config/db.php`](config/db.php) automatically creates the `rgcet_erequest` database, tables, and seed data on the first API call.

4. **Database credentials:**  
   By default, [`config/db.php`](config/db.php) uses standard XAMPP settings:
   - Host: `127.0.0.1` | Port: `3306` | User: `root` | Password: *(empty)*

5. **Open in browser:**
   ```text
   http://localhost/RGCET/
   ```

---

## 🔑 Demo Login Credentials

> **Note:** Seeded passwords in `database.sql` are automatically upgraded to **bcrypt** hashes on first login via `verifyPasswordAndUpgrade()` in [`config/db.php`](config/db.php).

| Role | Portal Page | Username / Register No | Password |
| :--- | :--- | :--- | :--- |
| **Student (CSE)** | `login.html` | `2021CSE045` | `password123` |
| **Student (ECE)** | `login.html` | `2021ECE012` | `password123` |
| **Department HOD** | `hod-login.html` | `hod` | `hod123` |
| **Admin (HOD Role)** | `admin-login.html` | `admin` | `admin123` |
| **Office (HOD Role)** | `hod-login.html` | `office` | `office123` |
| **Principal** | `principal-login.html` | `principal` | `principal123` |

---

## 🔒 Security Features

- **No public staff registration:** Only students can self-register (`role = 'student'`); HOD and Principal accounts are provisioned by the system administrator directly in the database.
- **Password hashing:** Passwords are hashed using PHP `password_hash(..., PASSWORD_DEFAULT)` (bcrypt) and verified with `password_verify()`.
- **SQL Injection protection:** All database queries use PDO prepared statements (`ATTR_EMULATE_PREPARES => false`).
- **Role-based route protection:** `Auth.requireAuth()` redirects unauthorized users away from protected Student, HOD, and Principal dashboards.

---

## 🚧 Future Enhancements

- [ ] **Department-wise HOD routing:** Separate HOD accounts per department (`CSE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `IT`, `BME`, `AI & DS`) with strict department-level request filtering.
- [ ] **Super Admin / Staff Management UI:** Manage HOD and Principal accounts directly from the portal.
- [ ] **Email / SMS notifications:** Instant alerts via SMTP / SMS gateway on status changes.
- [ ] **Digital signature & QR-verified PDF generation:** Downloadable signed receipts and status slips.
- [ ] **Online payment integration:** Optional fee payment for duplicate marksheets / courier charges.

---

## 👨‍💻 Author & Repository

- **Repository:** [College-Document-E-Request-Handling-System](https://github.com/harish-6104/College-Document-E-Request-Handling-System)
- **Institution:** Rajiv Gandhi College of Engineering and Technology (RGCET), Puducherry

<p align="center">
  If you found this project useful, please consider giving it a ⭐ on GitHub!
</p>
