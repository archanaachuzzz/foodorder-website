# QuickBite - Restaurant Online Food Ordering System

A cloud-based food ordering web application built with Node.js and Express, deployed on AWS.

## What This Project Does

QuickBite lets customers browse a restaurant menu, add items to their cart, and place orders online
with simulated payment. Customers can manage their profile and view order history. Admins can manage
food items, track all orders with payment and delivery details, and manage user accounts from a
dedicated dashboard.

The application is hosted on AWS EC2, stores images on Amazon S3, and uses MySQL (RDS) as the database.

## Technologies Used

- **Backend**: Node.js, Express.js
- **Database**: MySQL 8.0 (Amazon RDS in production)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (no frameworks)
- **Cloud**: AWS EC2, Amazon S3, VPC, IAM Roles
- **Security**: bcryptjs, JWT, Helmet.js, express-rate-limit
- **DevOps**: Git, GitHub Actions CI/CD, Docker, Nginx, PM2

## Quick Start with Docker (Recommended)

```bash
git clone https://github.com/yourusername/food-order-system.git
cd food-order-system
docker compose up -d
```

Open your browser and go to `http://localhost:3000`

The database is seeded automatically with 36 menu items across 7 categories and a default admin account.

## Default Admin Account

| Field | Value |
|-------|-------|
| Email |       |
| Password |    |

Login at `http://localhost:3000/login.html` then click your avatar in the top right and choose **Admin Panel**.
Email & Password removed in public version of readme

## Test Card (Simulated Payment)

| Field | Value |
|-------|-------|
| Card Number | 4111 1111 1111 1111 |
| Expiry | 12/26 |
| CVV | 123 |
| Cardholder Name | Any name |

Payment is simulated. No real charges are made. All payment info and delivery addresses are visible to admins in the Orders panel.

## Quick Start (Without Docker)

### Prerequisites

- Node.js 18 or higher
- MySQL 8.0
- Git

### Steps

1. Clone the repository
   ```bash
   git clone https://github.com/yourusername/food-order-system.git
   cd food-order-system
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Set up environment variables
   ```bash
   cp .env.example .env
   # edit .env and fill in your values
   ```

4. Create the database and seed data
   ```bash
   mysql -u root -p < scripts/schema.sql
   ```

5. Start the server
   ```bash
   npm start
   ```

6. Open your browser and go to `http://localhost:3000`

## Running Tests

Tests use Playwright with Chromium. Install dependencies first:

```bash
npm install
npx playwright install chromium
```

Make sure Docker is running, then run:

```bash
node tests/playwright.test.js
```

All 26 tests should pass.

## Pages

| Page | URL | Description |
|------|-----|-------------|
| Home | `/` | Landing page with hero banner |
| Menu | `/menu.html` | Browse and filter 36 food items |
| Cart | `/cart.html` | Cart with payment modal |
| Orders | `/orders.html` | My order history |
| Profile | `/profile.html` | Update name, profile picture, change password |
| Login | `/login.html` | Login |
| Register | `/register.html` | Create account |
| Admin Dashboard | `/admin-dashboard.html` | Stats and recent orders (admin only) |
| Manage Foods | `/admin-foods.html` | Add, edit, delete menu items (admin only) |
| Manage Orders | `/admin-orders.html` | View all orders with payment info (admin only) |
| Manage Users | `/admin-users.html` | Promote, demote, or delete users (admin only) |

## Project Structure

```
food-order-system/
├── src/
│   ├── config/
│   │   ├── database.js        MySQL2 connection pool
│   │   └── aws.js             S3 client config
│   ├── middleware/
│   │   └── auth.js            JWT verify, role check
│   └── routes/
│       ├── auth.js            register, login, profile, change-password
│       ├── foods.js           CRUD for food items
│       ├── orders.js          place and view orders
│       └── admin.js           dashboard, all orders, user management
├── public/
│   ├── index.html             Home page
│   ├── menu.html              Menu with search and filter
│   ├── cart.html              Cart and payment modal
│   ├── orders.html            Order history
│   ├── profile.html           User profile settings
│   ├── login.html             Login
│   ├── register.html          Register
│   ├── admin-dashboard.html   Admin overview
│   ├── admin-foods.html       Manage food items
│   ├── admin-orders.html      Manage orders
│   ├── admin-users.html       Manage users
│   ├── style.css              All styles
│   └── script.js              Shared JS (auth, cart, API helpers)
├── scripts/
│   ├── schema.sql             Database schema and seed data
│   ├── setup.sh               Install dependencies on EC2
│   ├── backup.sh              MySQL dump to S3
│   └── deploy.sh              Git pull and PM2 restart
├── infra/
│   └── nginx.conf             Nginx reverse proxy config
├── .github/workflows/
│   └── deploy.yml             GitHub Actions CI/CD
├── tests/
│   └── playwright.test.js     26 end-to-end tests
├── server.js                  Application entry point
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/register | Register new user | None |
| POST | /api/auth/login | Login | None |
| GET | /api/auth/me | Get current user info | User |
| PUT | /api/auth/profile | Update name and profile picture | User |
| PUT | /api/auth/change-password | Change password | User |
| GET | /api/foods | Get all food items | None |
| POST | /api/foods | Add food item | Admin |
| PUT | /api/foods/:id | Update food item | Admin |
| DELETE | /api/foods/:id | Delete food item | Admin |
| POST | /api/orders | Place an order with payment | User |
| GET | /api/orders | Get my orders | User |
| GET | /api/admin/dashboard | Dashboard stats | Admin |
| GET | /api/admin/orders | All orders with payment details | Admin |
| PUT | /api/admin/orders/:id/status | Update order status | Admin |
| GET | /api/admin/users | List all users | Admin |
| PUT | /api/admin/users/:id/role | Change user role | Admin |
| DELETE | /api/admin/users/:id | Delete a user | Admin |
| GET | /health | Health check | None |

## Security Features

- Password hashing with bcryptjs (saltRounds=10)
- JWT authentication with 24 hour expiry
- SQL injection prevention using parameterized queries only
- Server-side price lookup on every order (client price is never trusted)
- Integer coercion for food_id and quantity (prevents parameter tampering)
- Payment info sanitized to alphanumeric only (no raw card data stored)
- XSS protection with input sanitization and Helmet.js CSP headers
- Rate limiting: 1000 req/15min general, 50 req/15min on auth routes
- Role-based access control (User and Admin roles)
- Admins cannot be deleted via the API
- Admins cannot change their own role via the API

## Deployment

See `guide.md` for the complete step-by-step AWS deployment guide.
