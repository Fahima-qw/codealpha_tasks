# NEXORA — Full Stack Social Media Platform

**NEXORA** is a clean, minimal, responsive full-stack social media web application built with **HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, MongoDB, and Mongoose**. Developed as part of the **CodeAlpha Full Stack Development Internship**, it delivers complete authentication, social interactions, real-time feed updates, user discovery, bookmarking, and in-app notifications with zero frontend frameworks.

---

## Features

- **Authentication & Security**
  - User registration, login (via email or username), and logout
  - Password hashing with `bcryptjs` (12 salt rounds)
  - Stateless JWT authentication with persistent sessions
  - Protected REST API endpoints and owner-only authorization checks
  - Input validation, sanitization, HTTP/HTTPS URL verification, duplicate email/username prevention
  - Security headers (`helmet`), CORS configuration, and API rate limiting
- **User Profiles**
  - View own profile and other users' profiles (by ID or username)
  - Edit display name, username, bio, and profile picture URL
  - Followers and following counts with interactive list modals
  - Clean initials-based fallback avatar when no image URL is provided
- **Posts & Media**
  - Create text posts with optional image URL and live preview
  - Home feed with **For You** and **Following** tabs plus pagination
  - Edit and delete your own posts (with cascading cleanup of comments, notifications, and bookmarks)
  - Individual post detail view with direct shareable links
  - Hashtag parsing and click-to-filter discovery
- **Social Interactions**
  - Like / unlike toggle with duplicate prevention and live counters
  - Comments: add, view, and delete your own comments
  - Follow / unfollow system preventing self-follows and duplicate relationships
  - Save / bookmark posts with a dedicated **Saved Posts** view
- **Explore & Discovery**
  - Search users by username or full name
  - Filter posts by Latest, Popular, keyword, or `#hashtag`
  - Right sidebar displaying **Suggested Users**, **Trending Topics**, and **Popular Posts** powered by live MongoDB data
- **Notifications**
  - In-app notifications for new followers, post likes, and comments
  - Unread badge indicator in navigation
  - Mark individual notifications or all notifications as read
- **Account Settings**
  - Update profile details with live avatar preview
  - Change account password securely
- **Responsive Design**
  - Deep Navy (`#0B1120`), Navy Blue (`#111C35`), White (`#FFFFFF`), Cool Grey (`#AAB4C5`), Accent Blue (`#3157D5`), Subtle Border (`#27344A`)
  - 3-column desktop layout, tablet view, and mobile drawer + bottom navigation bar
  - Loading skeletons, toast notifications, confirmation modals, and empty states

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, Fetch API |
| **Backend** | Node.js, Express.js (REST API) |
| **Database** | MongoDB, Mongoose ODM |
| **Authentication** | JSON Web Tokens (JWT), `bcryptjs` |
| **Security** | `helmet`, `cors`, `express-rate-limit`, `dotenv` |

---

## Project Structure

```text
CodeAlpha_SocialMediaPlatform/
├── frontend/
│   ├── assets/
│   │   └── favicon.svg
│   ├── css/
│   │   ├── variables.css
│   │   ├── base.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   ├── auth.css
│   │   └── responsive.css
│   ├── js/
│   │   ├── config.js
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── icons.js
│   │   ├── utils.js
│   │   ├── ui.js
│   │   ├── sidebar.js
│   │   ├── posts.js
│   │   ├── login.js
│   │   ├── register.js
│   │   ├── home.js
│   │   ├── explore.js
│   │   ├── profile.js
│   │   ├── notifications.js
│   │   ├── saved.js
│   │   ├── settings.js
│   │   └── post.js
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── explore.html
│   ├── profile.html
│   ├── notifications.html
│   ├── saved.html
│   ├── settings.html
│   └── post.html
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── postController.js
│   │   ├── commentController.js
│   │   └── notificationController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   ├── Comment.js
│   │   └── Notification.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── postRoutes.js
│   │   ├── commentRoutes.js
│   │   └── notificationRoutes.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── sanitize.js
│   │   └── validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** v18 or higher
- **MongoDB** (local MongoDB Community Server or a free MongoDB Atlas cluster)

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env`:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env` and set your values:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/nexora
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5000,http://127.0.0.1:5000,http://localhost:5500,http://127.0.0.1:5500
```

Generate a strong `JWT_SECRET` using Node:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Connect MongoDB

- **Local MongoDB:** Start your MongoDB service (`mongod`) and keep `MONGO_URI=mongodb://127.0.0.1:27017/nexora`.
- **MongoDB Atlas:** Create a cluster, allow your IP address in Network Access, create a database user, and paste the connection string into `MONGO_URI`.

### 4. Start the Application

The Express backend serves both the REST API (`/api/*`) and the static frontend from a single server:

```bash
cd backend
npm start
```

Or with auto-reload during development:

```bash
cd backend
npm run dev
```

Open your browser at:

```text
http://localhost:5000
```

> **Optional separate frontend server:** You can also open `frontend/index.html` using VS Code Live Server (`http://127.0.0.1:5500`). `frontend/js/config.js` automatically targets `http://localhost:5000/api` when served from another port.

---

## REST API Overview

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Log in with email or username |
| `GET` | `/api/auth/me` | Private | Get the authenticated user profile |
| `PUT` | `/api/auth/password` | Private | Change account password |

### Users
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/search?q=` | Public | Search users by username or name |
| `GET` | `/api/users/suggestions` | Public / Private | Get suggested users to follow |
| `PUT` | `/api/users/profile` | Private | Update authenticated user profile |
| `GET` | `/api/users/:id` | Public | Get user profile by ObjectId or username |
| `GET` | `/api/users/:id/followers` | Public | List a user's followers |
| `GET` | `/api/users/:id/following` | Public | List accounts a user follows |
| `POST` | `/api/users/:id/follow` | Private | Follow a user |
| `DELETE` | `/api/users/:id/follow` | Private | Unfollow a user |

### Posts
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/posts` | Public / Private | List posts (`feed`, `author`, `search`, `tag`, `sort`, `page`, `limit`) |
| `GET` | `/api/posts/trending` | Public | Trending hashtags and popular posts |
| `GET` | `/api/posts/saved` | Private | Get bookmarked posts |
| `POST` | `/api/posts` | Private | Create a new post |
| `GET` | `/api/posts/:id` | Public | Get a single post by ID |
| `PUT` | `/api/posts/:id` | Private (owner) | Edit a post |
| `DELETE` | `/api/posts/:id` | Private (owner) | Delete a post and related records |
| `POST` | `/api/posts/:id/like` | Private | Toggle like / unlike on a post |
| `POST` | `/api/posts/:id/save` | Private | Toggle bookmark on a post |

### Comments
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/posts/:id/comments` | Public | Get comments for a post |
| `POST` | `/api/posts/:id/comments` | Private | Add a comment to a post |
| `DELETE` | `/api/comments/:id` | Private (owner) | Delete a comment |

### Notifications
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notifications` | Private | Get user notifications and unread count |
| `PUT` | `/api/notifications/read-all` | Private | Mark all notifications as read |
| `PUT` | `/api/notifications/:id/read` | Private (recipient) | Mark a single notification as read |

---

## License

Developed as part of the CodeAlpha Full Stack Development Internship.
