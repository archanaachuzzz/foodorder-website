-- schema.sql - creates all the database tables for FoodHub
-- run this file once to set up your database

CREATE DATABASE IF NOT EXISTS foodhub;
USE foodhub;

-- users table stores all registered customers and admins
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    profile_pic VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- foods table stores the restaurant menu items
CREATE TABLE IF NOT EXISTS foods (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url VARCHAR(500),
    category VARCHAR(100) DEFAULT 'Main Course',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- orders table stores each customer order
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'confirmed', 'preparing', 'delivered', 'cancelled') DEFAULT 'pending',
    payment_info VARCHAR(50) DEFAULT NULL,
    delivery_address VARCHAR(300) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- order_items table stores the individual items in each order
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    food_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE
);

-- default admin account (password: admin123)
INSERT IGNORE INTO users (name, email, password_hash, role) VALUES
('Admin', 'admin@quickbite.com', '$2a$10$/D0J07Sv6wWUBx9eTi4n6uMCsnaSQJyE.QbsOtBKkBXjGw588nqLi', 'admin');

-- insert a large set of realistic menu items

-- Burgers
INSERT INTO foods (name, description, price, image_url, category) VALUES
('Classic Chicken Burger', 'Juicy grilled chicken patty with lettuce, tomato, and mayo in a toasted bun', 199.00, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', 'Burgers'),
('Cheese Burst Burger', 'Double beef patty loaded with melted cheddar and caramelized onions', 249.00, 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=400', 'Burgers'),
('Spicy Veggie Burger', 'Crispy veggie patty with jalapenos, sriracha mayo, and fresh veggies', 179.00, 'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=400', 'Burgers'),
('BBQ Bacon Burger', 'Smoky beef patty with crispy bacon strips, BBQ sauce, and onion rings', 299.00, 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400', 'Burgers'),
('Mushroom Swiss Burger', 'Grilled beef patty topped with sauteed mushrooms and Swiss cheese', 269.00, 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=400', 'Burgers');

-- Pizza
INSERT INTO foods (name, description, price, image_url, category) VALUES
('Pepperoni Pizza', 'Classic pepperoni pizza with mozzarella and tangy tomato sauce', 349.00, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400', 'Pizza'),
('Margherita Pizza', 'Simple and delicious with fresh tomatoes, basil, and mozzarella', 299.00, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400', 'Pizza'),
('BBQ Chicken Pizza', 'Tender chicken pieces, BBQ sauce, red onions, and mozzarella cheese', 379.00, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400', 'Pizza'),
('Paneer Tikka Pizza', 'Indian fusion pizza with spiced paneer, capsicum, and onions', 359.00, 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=400', 'Pizza'),
('Farmhouse Pizza', 'Loaded with capsicum, onions, mushrooms, tomatoes, and mozzarella', 329.00, 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=400', 'Pizza');

-- Snacks
INSERT INTO foods (name, description, price, image_url, category) VALUES
('French Fries', 'Crispy golden french fries seasoned with sea salt', 99.00, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400', 'Snacks'),
('Paneer Tikka', 'Grilled cottage cheese cubes marinated in spiced yogurt', 229.00, 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400', 'Snacks'),
('Chicken Wings', 'Crispy fried chicken wings tossed in hot buffalo sauce', 249.00, 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400', 'Snacks'),
('Mozzarella Sticks', 'Fried mozzarella sticks with marinara dipping sauce', 179.00, 'https://images.unsplash.com/photo-1548340748-6d2b7d7da280?w=400', 'Snacks'),
('Onion Rings', 'Beer-battered onion rings fried to golden perfection', 129.00, 'https://images.unsplash.com/photo-1645066804048-080d5fe87ae3?w=400', 'Snacks'),
('Garlic Bread', 'Toasted bread with garlic butter and herbs, served with cheese dip', 99.00, 'https://images.unsplash.com/photo-1556008531-57e6eefc7be4?w=400', 'Snacks');

-- Main Course
INSERT INTO foods (name, description, price, image_url, category) VALUES
('Veg Biryani', 'Fragrant basmati rice cooked with mixed vegetables and whole spices', 199.00, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400', 'Main Course'),
('Chicken Biryani', 'Aromatic basmati rice layered with spiced chicken and caramelized onions', 269.00, 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400', 'Main Course'),
('Butter Chicken', 'Tender chicken pieces in rich buttery tomato gravy, served with naan', 279.00, 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=400', 'Main Course'),
('Paneer Butter Masala', 'Soft paneer cubes in a smooth, spiced tomato and cashew gravy', 249.00, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400', 'Main Course'),
('Dal Makhani', 'Slow-cooked black lentils with butter, cream, and Indian spices', 179.00, 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400', 'Main Course'),
('Grilled Fish Fillet', 'Herb-marinated fish fillet grilled to perfection with lemon butter', 319.00, 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400', 'Main Course');

-- Pasta
INSERT INTO foods (name, description, price, image_url, category) VALUES
('Pasta Alfredo', 'Creamy Alfredo sauce with parmesan and fettuccine pasta', 249.00, 'https://images.unsplash.com/photo-1608219992759-8d74ed8d76eb?w=400', 'Pasta'),
('Penne Arrabbiata', 'Spicy tomato sauce with garlic and red chili flakes tossed with penne', 219.00, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400', 'Pasta'),
('Spaghetti Bolognese', 'Classic Italian meat sauce slow-cooked with herbs and parmesan', 269.00, 'https://images.unsplash.com/photo-1598866594230-a7c12756260f?w=400', 'Pasta'),
('Mac and Cheese', 'Creamy three-cheese macaroni baked to a golden top', 199.00, 'https://images.unsplash.com/photo-1707528904014-658b4c068ec5?w=400', 'Pasta');

-- Desserts
INSERT INTO foods (name, description, price, image_url, category) VALUES
('Chocolate Brownie', 'Rich fudgy chocolate brownie served warm with vanilla ice cream', 149.00, 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=400', 'Desserts'),
('Gulab Jamun', 'Soft milk-solid dumplings soaked in rose-flavored sugar syrup', 99.00, 'https://images.unsplash.com/photo-1593701461250-d7b22dfd3a77?w=400', 'Desserts'),
('Cheesecake Slice', 'New York style creamy cheesecake on a buttery graham cracker crust', 179.00, 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=400', 'Desserts'),
('Kulfi', 'Traditional Indian ice cream in rich pistachio and cardamom flavor', 89.00, 'https://images.unsplash.com/photo-1579954115563-e72bf1381629?w=400', 'Desserts'),
('Tiramisu', 'Classic Italian dessert with espresso-soaked ladyfingers and mascarpone', 199.00, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400', 'Desserts');

-- Drinks
INSERT INTO foods (name, description, price, image_url, category) VALUES
('Mango Lassi', 'Refreshing yogurt-based mango drink blended with cardamom', 89.00, 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400', 'Drinks'),
('Fresh Lime Soda', 'Chilled lime soda with a hint of mint and black salt', 69.00, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400', 'Drinks'),
('Cold Coffee', 'Creamy blended cold coffee with vanilla ice cream', 99.00, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400', 'Drinks'),
('Strawberry Milkshake', 'Thick and creamy strawberry milkshake topped with whipped cream', 119.00, 'https://images.unsplash.com/photo-1686638745403-d21193f16b2f?w=400', 'Drinks'),
('Masala Chai', 'Traditional Indian spiced tea brewed with ginger, cardamom, and milk', 49.00, 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400', 'Drinks');

SELECT CONCAT('Database setup complete! Inserted ', COUNT(*), ' food items.') AS message FROM foods;
