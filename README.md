# Pharmazee Sales Portal

A React-based sales and order management dashboard for Pharmazee. Built with Vite, TypeScript, and Tailwind CSS, this application provides advanced sales workflows including Stripe payments, user management, agent tracking, and checkout link generation.

## Features

- **Authentication** — Secure login with role-based access control
- **Order Management** — Create, view, and manage customer orders
- **Order by Email** — Dedicated workflow for email-based order lookup and creation
- **Coupon Management** — Create and apply promotional coupons
- **User Management** — View and manage customer accounts
- **Agent Management** — Track agents and their orders
- **Intakes** — Manage customer intake records
- **Checkout Links** — Generate and manage checkout links
- **Add Product** — Add products to the catalog
- **Stripe Payments** — Integrated Stripe payment processing
- **Dashboard** — Overview of orders, customers, and sales metrics

## Tech Stack

| Category | Technologies |
|----------|-------------|
| Framework | React 18, TypeScript |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS |
| State Management | Zustand |
| Routing | React Router v6 (basename: `/sales`) |
| Forms & Validation | React Hook Form, Zod |
| HTTP Client | Axios |
| Payments | Stripe (`@stripe/react-stripe-js`) |
| UI Icons | Lucide React |

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or higher
- npm (comes with Node.js)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/shiv-dev-01/pharmazee00.git
cd pharmazee00
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables (optional)

Create a `.env` file in the project root for Stripe:

```env
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here
```

### 4. Start the development server

```bash
npm run dev
```

The app will be available at `http://localhost:5173/sales`.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the app for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint on the codebase |

## Project Structure

```
src/
├── assets/          # Images, logos, and static files
├── components/      # Reusable UI components
├── lib/             # API services, hooks, types, validations
├── pages/           # Route-level page components
├── store/           # Zustand state stores
└── styles/          # Global styles
```

## API Configuration

The backend API base URL and endpoints are configured in `src/lib/config.ts`:

```ts
export const API_BASE_URL = "https://panel.whitelabelmd.com/pharmazee/api";
```

Stripe publishable key can be set via `VITE_STRIPE_PUBLISHABLE_KEY` in `.env`.

## Building for Production

```bash
npm run build
```

Output is written to the `dist/` directory. Deploy under the `/sales` path to match the router basename.

## License

Private — internal use.
