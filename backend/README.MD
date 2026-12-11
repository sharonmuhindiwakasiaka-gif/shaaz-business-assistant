# Shaaz Business Assistant

Shaaz Business Assistant is a business management application designed to help small businesses manage their daily operations.

## Features

- User registration and secure login
- Business profile management
- Sales recording and management
- Product and inventory management
- Expense tracking
- Business-specific data isolation
- Dashboard with sales, expenses and profit summaries
- Sales reports and PDF exports
- Monthly business performance comparison
- Low-stock alerts

## Technologies Used

- Python
- Flask
- MariaDB / MySQL
- HTML
- CSS
- JavaScript
- Chart.js

## Project Structure

```text
shaaz-business-assistant/
├── backend/
│   ├── app.py
│   ├── db.py
│   ├── test_connection.py
│   └── README.MD
├── index.html
├── login.html
├── script.js
├── style.css
└── .env
```

## Installation

1. Install Python.
2. Install MariaDB or MySQL.
3. Create the database named `shaaz_business_db`.
4. Install the required Python packages:

```bash
pip install flask flask-cors mysql-connector-python python-dotenv
```

5. Create a `.env` file in the main project folder with your database configuration:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=shaaz_business_db
```

6. Start the application from the backend folder:

```bash
python app.py
```

7. Open the application in your browser using the configured local frontend address.

## Security

- Passwords are stored as secure password hashes.
- Authentication uses Flask sessions.
- Business data is separated by business ID.
- Database credentials are stored in environment variables.

## Developer

Shaaz Business Assistant