from db import get_connection

connection = None

try:
    connection = get_connection()

    if connection.is_connected():
        print("Database connection successful!")

except Exception as error:
    print("Database connection failed:", error)

finally:
    if connection and connection.is_connected():
        connection.close()
