# StudentMart

StudentMart is a campus shopping app with a MongoDB-backed catalog, student accounts, persistent carts, cash-on-delivery checkout, order tracking, and an admin store dashboard.

## Run locally

1. Start MongoDB.
2. In `server/.env`, configure `MONGO_URI`, a strong `JWT_SECRET`, and `PORT=5001`.
3. Start the API:

   ```sh
   cd server
   npm install
   npm start
   ```

4. Start the storefront in another terminal:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

The storefront uses `http://localhost:5001` by default. Set `VITE_API_URL` if the API runs at another URL. At startup, the API adds any missing sample products without overwriting existing products, inventory, or admin edits.

## Store flows

- Students can register at `/register/student`, sign in at `/login/student`, place orders, and view them at `/orders`.
- Admins sign in at `/login/admin` and manage products and order fulfillment at `/admin`. Public registration always creates a student account; an admin role must be granted by a trusted operator.
- Checkout currently supports cash on delivery. Online payment requires configuring a payment provider before enabling it.
