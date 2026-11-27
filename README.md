# Canteen Menu & Orders Web Application

A full-stack web application for browsing a campus/office canteen menu, placing food orders for counter pickup (**no online payment**), tracking order status in real time, and managing kitchen orders and menu items.

Built as a Mini Group Project using **Python Django**, **Django REST Framework**, **Django ORM**, and **React**.

---

## Features

### Customer (Student / Staff)
- **Live Canteen Menu:** Browse menu items with real-time search, category filters (`Breakfast`, `Lunch`, `Snacks`, `Drinks`), and availability badges.
- **Menu Item Details:** View full descriptions, pricing, availability, and select quantities.
- **Shopping Cart & Order Placement:** Add/remove items, adjust quantities dynamically, add pickup notes, and place orders (Pay at Counter — no online payment gateway).
- **Order Tracker:** Track order status live (`Pending` → `Preparing` → `Ready for Pickup` → `Completed`) by Order ID or Customer ID.

### Canteen Staff
- **Kitchen Order Queue:** View incoming orders in a management table, filter by status, inspect ordered items, and update order statuses asynchronously.
- **Menu Management (CRUD):** Create new menu items, edit prices/descriptions, toggle availability (In Stock / Sold Out), and delete items.

---

## Tech Stack & Architecture

This project follows a decoupled **MVC / MVT + REST API** architecture:

- **Backend:** Python, Django, Django REST Framework (DRF), `django-cors-headers`
- **Database & ORM:** SQLite (development) / PostgreSQL — all database operations strictly use **Django ORM** (no raw SQL)
- **Frontend:** React (Vite), React Router, Axios (asynchronous fetching without page reloads)

### Project Structure

```text
canteen-menu-orders/
├── backend/                  # Django Backend
│   ├── canteen_project/      # Project settings & root URLs
│   ├── orders/               # App: models, serializers, views, urls
│   ├── manage.py
│   └── requirements.txt
├── frontend/                 # React (Vite) Frontend
│   └── src/
│       ├── api/              # Axios API service layer
│       ├── components/       # Reusable UI components
│       ├── context/          # CartContext global state
│       └── pages/            # Dynamic pages
├── .gitignore
└── README.md
```
