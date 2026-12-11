
from flask import Flask, jsonify, request, send_from_directory, session
from werkzeug.security import generate_password_hash, check_password_hash
from flask_cors import CORS
from db import get_connection
from functools import wraps
import math
import os


app = Flask(__name__)

app.secret_key = os.environ.get("FLASK_SECRET_KEY") or os.urandom(32)

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False

CORS(app, supports_credentials=True)

# PROTECT ROUTES FROM UNAUTHENTICATED USERS
def login_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if not session.get("user_id"):
            return jsonify({"message": "Please log in first."}), 401

        return function(*args, **kwargs)

    return wrapper

def get_current_business_id(cursor):
    cursor.execute("""
        SELECT business_id
    # GET BUSINESS ID OF LOGGED-IN USER

    
        FROM users
        WHERE user_id = %s
    """, (session["user_id"],))

    user = cursor.fetchone()

    if not user or not user["business_id"]:
        return None

    return user["business_id"]
# GET ALL BUSINESSES




# GET ALL PRODUCTS AND ADD NEW PRODUCTS


@app.route("/api/products", methods=["GET", "POST"])
@login_required
def get_products():

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)
    business_id = get_current_business_id(cursor)

    if business_id is None:
        cursor.close()
        connection.close()
        return jsonify({"message": "Business account not found"}), 403

    # VIEW PRODUCTS
    if request.method == "GET":

        cursor.execute("""
    SELECT * FROM products
    WHERE business_id = %s
""", (business_id,))
        products = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify(products)

    # ADD NEW PRODUCT
    data = request.get_json(silent=True) or {}

    business_name = data.get("business_name")
    product_name = data.get("name")
    quantity = data.get("quantity")
    price = data.get("price", 0)

    try:
       
        quantity = int(quantity)
        price = float(price)

        if (
            not product_name or
            quantity < 0 or
            price < 0 or
            not math.isfinite(price)
        ):
            raise ValueError()

    except (TypeError, ValueError):

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Invalid product details"
        }), 400

    product_name = product_name.strip()

    if not product_name:

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Product name is required"
        }), 400

    # CHECK WHETHER PRODUCT ALREADY EXISTS
    cursor.execute("""
        SELECT product_id FROM products
        WHERE business_id = %s AND product_name = %s
    """, (business_id, product_name))

    existing_product = cursor.fetchone()

    if existing_product:

        product_id = existing_product["product_id"]

        cursor.execute("""
            UPDATE products
            SET quantity = %s, price = %s
            WHERE product_id = %s AND business_id = %s
        """, (quantity, price, product_id, business_id))

    else:

        cursor.execute("""
            INSERT INTO products
            (business_id, product_name, quantity, price)
            VALUES (%s, %s, %s, %s)
        """, (business_id, product_name, quantity, price))

        product_id = cursor.lastrowid

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({
        "message": "Product saved successfully",
        "product_id": product_id
    }), 201

    # DELETE PRODUCT

@app.route("/api/products/<int:product_id>", methods=["DELETE"])
@login_required
def delete_product(product_id):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)

    business_id = get_current_business_id(cursor)

    if business_id is None:
        cursor.close()
        connection.close()
        return jsonify({
            "message": "Business account not found"
        }), 403

   
    try:
        
        # CHECK WHETHER PRODUCT EXISTS
        cursor.execute("""
            SELECT product_id
            FROM products
            WHERE product_id = %s AND business_id = %s
        """, (product_id, business_id))

        product = cursor.fetchone()

        if not product:
            return jsonify({
                "message": "Product not found"
            }), 404

        # CHECK WHETHER PRODUCT HAS SALES
        cursor.execute("""
            SELECT sale_id
            FROM sales
            WHERE product_id = %s AND business_id = %s
            LIMIT 1
        """, (product_id, business_id))

        existing_sale = cursor.fetchone()

        if existing_sale:
            return jsonify({
                "message": "This product has sales records and cannot be deleted."
            }), 409

        # DELETE PRODUCT
        cursor.execute("""
            DELETE FROM products
            WHERE product_id = %s AND business_id = %s
        """, (product_id, business_id))

        connection.commit()

        return jsonify({
            "message": "Product deleted successfully"
        }), 200

    except (TypeError, ValueError):

        connection.rollback()

        return jsonify({
            "message": "Invalid business ID"
        }), 400

    except Exception as error:

        connection.rollback()
        print("Delete product error:", error)

        return jsonify({
            "message": "Could not delete product"
        }), 500

    finally:
        cursor.close()
        connection.close()

# EDIT PRODUCT

@app.route("/api/products/<int:product_id>", methods=["PUT"])
@login_required
def edit_product(product_id):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)
    business_id = get_current_business_id(cursor)

    if business_id is None:
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Business account not found"
        }), 403
    data = request.get_json(silent=True) or {}

    try:
       
        product_name = data.get("name")
        quantity = int(data.get("quantity"))
        price = float(data.get("price"))

        if (
            not product_name or
            not product_name.strip() or
            quantity < 0 or
            price < 0 or
            not math.isfinite(price)
        ):
            raise ValueError()

        product_name = product_name.strip()

        # CHECK WHETHER PRODUCT EXISTS
        cursor.execute("""
            SELECT product_id
            FROM products
            WHERE product_id = %s AND business_id = %s
        """, (product_id, business_id))

        product = cursor.fetchone()

        if not product:
            return jsonify({
                "message": "Product not found"
            }), 404

        # CHECK FOR DUPLICATE PRODUCT NAME
        cursor.execute("""
            SELECT product_id
            FROM products
            WHERE business_id = %s
            AND product_name = %s
            AND product_id != %s
        """, (business_id, product_name, product_id))

        duplicate = cursor.fetchone()

        if duplicate:
            return jsonify({
                "message": "Another product already uses this name"
            }), 409

        # UPDATE PRODUCT
        cursor.execute("""
            UPDATE products
            SET product_name = %s,
                quantity = %s,
                price = %s
            WHERE product_id = %s
            AND business_id = %s
        """, (product_name, quantity, price, product_id, business_id))

        connection.commit()

        return jsonify({
            "message": "Product updated successfully"
        }), 200

    except (TypeError, ValueError):

        connection.rollback()

        return jsonify({
            "message": "Please enter valid product details"
        }), 400

    except Exception as error:

        connection.rollback()
        print("Edit product error:", error)

        return jsonify({
            "message": "Could not update product"
        }), 500

    finally:
        cursor.close()
        connection.close()
    



# GET ALL SALES AND RECORD NEW SALES


@app.route("/api/sales", methods=["GET", "POST"])
@login_required
def get_sales():

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)

    business_id = get_current_business_id(cursor)
    if business_id is None:
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Business not found" 
        }), 404
    

    # VIEW SALES
    if request.method == "GET":

        cursor.execute("""
            SELECT sales.*, products.product_name
            FROM sales
            JOIN products
            ON sales.product_id = products.product_id
            AND sales.business_id = products.business_id
            WHERE sales.business_id = %s
            ORDER BY sales.sale_date DESC
        """, (business_id,))
        sales = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify(sales)

    # RECORD NEW SALE
    data = request.get_json(silent=True) or {}

    try:
        product_id = int(data.get("product_id"))
        quantity = int(data.get("quantity"))
        amount = float(data.get("amount"))
        sale_date = data.get("sale_date")

        if (
            quantity <= 0 or
            amount <= 0 or
            not math.isfinite(amount) or
            not sale_date
        ):
            raise ValueError()

    except (TypeError, ValueError):

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Invalid sale details"
        }), 400

    # CHECK PRODUCT AND LOCK STOCK
    cursor.execute("""
        SELECT quantity FROM products
        WHERE product_id = %s AND business_id = %s
        FOR UPDATE
    """, (product_id, business_id))

    product = cursor.fetchone()

    if not product:

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Product not found"
        }), 404

    # CHECK AVAILABLE STOCK
    if product["quantity"] < quantity:

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Not enough stock available"
        }), 400

    # INSERT SALE
    cursor.execute("""
        INSERT INTO sales
        (business_id, product_id, quantity, amount, sale_date)
        VALUES (%s, %s, %s, %s, %s)
    """, (business_id, product_id, quantity, amount, sale_date))

    new_sale_id = cursor.lastrowid

    # REDUCE STOCK
    cursor.execute("""
        UPDATE products
        SET quantity = quantity - %s
        WHERE product_id = %s AND business_id = %s
    """, (quantity, product_id, business_id))

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({
        "message": "Sale recorded successfully",
        "sale_id": new_sale_id
    }), 201



# EDIT EXISTING SALE


@app.route("/api/sales/<int:sale_id>", methods=["PUT"])
@login_required
def edit_sale(sale_id):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)

    data = request.get_json(silent=True) or {}
    business_id = get_current_business_id(cursor)

    if business_id is None:
        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Business account not found"
        }), 403

    try:
        new_product_id = int(data.get("product_id"))
        new_quantity = int(data.get("quantity"))
        new_amount = float(data.get("amount"))

        if (
            new_quantity <= 0 or
            new_amount <= 0 or
            not math.isfinite(new_amount)
        ):
            raise ValueError()

    except (TypeError, ValueError):

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Invalid sale details"
        }), 400
    # FIND ORIGINAL SALE
    cursor.execute("""
        SELECT * FROM sales
        WHERE sale_id = %s AND business_id = %s
        FOR UPDATE
    """, (sale_id, business_id))

    old_sale = cursor.fetchone()

    if not old_sale:

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Sale not found"
        }), 404

    # USE OLD DATE IF NO NEW DATE IS PROVIDED
    new_sale_date = data.get("sale_date") or old_sale["sale_date"]

    # FIND ORIGINAL PRODUCT
    cursor.execute("""
        SELECT quantity FROM products
        WHERE product_id = %s AND business_id = %s
        FOR UPDATE
    """, (old_sale["product_id"], business_id))

    old_product = cursor.fetchone()

    # FIND NEW PRODUCT
    cursor.execute("""
        SELECT quantity FROM products
        WHERE product_id = %s AND business_id = %s
        FOR UPDATE
    """, (new_product_id, business_id))

    new_product = cursor.fetchone()

    if not old_product or not new_product:

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Product not found"
        }), 404

    # CALCULATE AVAILABLE STOCK
    available_stock = new_product["quantity"]

    if old_sale["product_id"] == new_product_id:

        available_stock += old_sale["quantity"]

    # CHECK AVAILABLE STOCK
    if available_stock < new_quantity:

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Not enough stock available"
        }), 400

    # RESTORE ORIGINAL STOCK
    cursor.execute("""
        UPDATE products
        SET quantity = quantity + %s
        WHERE product_id = %s AND business_id = %s
    """, (
        old_sale["quantity"],
        old_sale["product_id"],
        business_id
    ))

    # DEDUCT NEW STOCK
    cursor.execute("""
        UPDATE products
        SET quantity = quantity - %s
        WHERE product_id = %s AND business_id = %s
    """, (
        new_quantity,
        new_product_id,
        business_id
    ))

    # UPDATE SALE
    cursor.execute("""
        UPDATE sales
        SET product_id = %s,
            quantity = %s,
            amount = %s,
            sale_date = %s
        WHERE sale_id = %s AND business_id = %s
    """, (
        new_product_id,
        new_quantity,
        new_amount,
        new_sale_date,
        sale_id,
        business_id
    ))

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({
        "message": "Sale updated successfully"
    }), 200


# DELETE EXISTING SALE



@app.route("/api/sales/<int:sale_id>", methods=["DELETE"])
@login_required
def delete_sale(sale_id):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)

    business_id = get_current_business_id(cursor)

    if business_id is None:
        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Business account not found"
        }), 403

    # FIND SALE
    cursor.execute("""
        SELECT * FROM sales
        WHERE sale_id = %s AND business_id = %s
        FOR UPDATE
    """, (sale_id, business_id))

    sale = cursor.fetchone()

    if not sale:

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Sale not found"
        }), 404

    # RESTORE PRODUCT STOCK
    cursor.execute("""
        UPDATE products
        SET quantity = quantity + %s
        WHERE product_id = %s AND business_id = %s
    """, (
        sale["quantity"],
        sale["product_id"],
        business_id
    ))

    if cursor.rowcount == 0:

        connection.rollback()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Associated product not found"
        }), 404

    # DELETE SALE
    cursor.execute("""
        DELETE FROM sales
        WHERE sale_id = %s AND business_id = %s
    """, (sale_id, business_id))

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({
        "message": "Sale deleted successfully"
    }), 200


# GET ALL EXPENSES AND ADD NEW EXPENSES


@app.route("/api/expenses", methods=["GET", "POST"])
@login_required
def get_expenses():

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)

    # GET LOGGED-IN BUSINESS ID
    business_id = get_current_business_id(cursor)

    if business_id is None:

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Business account not found"
        }), 403

    # VIEW EXPENSES
    if request.method == "GET":

        cursor.execute("""
            SELECT * FROM expenses
            WHERE business_id = %s
            ORDER BY expense_id DESC
        """, (business_id,))

        expenses = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify(expenses)

    # ADD NEW EXPENSE
    data = request.get_json(silent=True) or {}

    expense_name = data.get("name")
    expense_date = data.get("date")

    try:
        amount = float(data.get("amount"))

        if (
            not expense_name or
            amount <= 0 or
            not math.isfinite(amount) or
            not expense_date
        ):
            raise ValueError()

    except (TypeError, ValueError):

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Invalid expense details"
        }), 400

    expense_name = expense_name.strip()

    if not expense_name:

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Expense name is required"
        }), 400

    cursor.execute("""
        INSERT INTO expenses
        (business_id, expense_name, amount, expence_date)
        VALUES (%s, %s, %s, %s)
    """, (business_id, expense_name, amount, expense_date))

    new_expense_id = cursor.lastrowid

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({
        "message": "Expense added successfully",
        "expense_id": new_expense_id
    }), 201

# EDIT EXISTING EXPENSE



@app.route("/api/expenses/<int:expense_id>", methods=["PUT"])
@login_required
def update_expense(expense_id):

    data = request.get_json(silent=True) or {}

    expense_name = data.get("name")

    try:
        amount = float(data.get("amount"))

        if (
            not expense_name or
            amount <= 0 or
            not math.isfinite(amount)
        ):
            raise ValueError()

    except (TypeError, ValueError):

        return jsonify({
            "message": "Invalid expense details"
        }), 400

    expense_name = expense_name.strip()

    if not expense_name:

        return jsonify({
            "message": "Expense name is required"
        }), 400

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)
    # GET LOGGED-IN BUSINESS ID
    business_id = get_current_business_id(cursor)

    if business_id is None:

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Business account not found"
        }), 403

    # CHECK EXPENSE OWNERSHIP
    cursor.execute("""
        SELECT expense_id FROM expenses
        WHERE expense_id = %s AND business_id = %s
    """, (expense_id, business_id))

    existing_expense = cursor.fetchone()

    if not existing_expense:

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Expense not found"
        }), 404

    # UPDATE EXPENSE
    cursor.execute("""
        UPDATE expenses
        SET expense_name = %s, amount = %s
        WHERE expense_id = %s AND business_id = %s
    """, (expense_name, amount, expense_id, business_id))

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({
        "message": "Expense updated successfully"
    }), 200


# DELETE EXISTING EXPENSE
@app.route("/api/expenses/<int:expense_id>", methods=["DELETE"])
@login_required
def delete_expense(expense_id):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)
    business_id = get_current_business_id(cursor)

    if business_id is None:
        cursor.close()
        connection.close()
        return jsonify({
            "message": "Business account not found"
        }), 403

    cursor.execute("""
        DELETE FROM expenses
        WHERE expense_id = %s AND business_id = %s
    """, (expense_id, business_id))

    if cursor.rowcount == 0:
        cursor.close()
        connection.close()
        return jsonify({
            "message": "Expense not found"
        }), 404

    connection.commit()
    cursor.close()
    connection.close()

    return jsonify({
        "message": "Expense deleted successfully"
    }), 200

# GET BUSINESS SETTINGS


   # UPDATE BUSINESS SETTINGS




@app.route("/api/business/<int:business_id>", methods=["GET"])
@login_required
def get_business(business_id):
    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        current_business_id = get_current_business_id(cursor)

        if not current_business_id:
            return jsonify({
                "message": "Business account not found"
            }), 403

        cursor.execute("""
            SELECT * FROM businesses
            WHERE business_id = %s
        """, (current_business_id,))

        business = cursor.fetchone()

        if not business:
            return jsonify({
                "message": "Business not found"
            }), 404

        return jsonify(business), 200

    except Exception as error:
        print("Load business error:", error)
        return jsonify({
            "message": "Could not load business details"
        }), 500

    finally:
        cursor.close()
        connection.close()


@app.route("/api/business/<int:business_id>", methods=["PUT"])
@login_required
def update_business(business_id):

    data = request.get_json() or {}

    business_name = data.get("business_name")
    phone = data.get("phone")
    address = data.get("address")

    if not business_name or not phone or not address:
        return jsonify({"message": "All business details are required."}), 400

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        current_business_id = get_current_business_id(cursor)

        if not current_business_id:
            return jsonify({"message": "Business not found."}), 403

        cursor.execute("""
            UPDATE businesses
            SET business_name = %s,
                phone = %s,
                address = %s
            WHERE business_id = %s
        """, (business_name, phone, address, current_business_id))

        connection.commit()

        return jsonify({
            "message": "Business details updated successfully"
        }), 200

    except Exception as e:
        connection.rollback()
        print("Business update error:", e)
        return jsonify({"message": "Business update failed."}), 500

    finally:
        cursor.close()
        connection.close()

       

@app.route("/script.js")
def registration_script():
    project_folder = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..")
    )
   
    return send_from_directory(project_folder, "script.js")
#register


@app.route("/register")
def registration_page():
    project_folder = os.path.dirname(os.path.abspath(__file__))
    return send_from_directory(project_folder, "register.html")

# USER REGISTRATION API
@app.route("/api/register", methods=["POST"])
def register_user():
    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid registration details."
        }), 400

    full_name = (data.get("full_name") or "").strip()
    business_name = (data.get("business_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not full_name or not business_name or not email or not password:
        return jsonify({
            "message": "Please fill in all registration fields."
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must be at least 8 characters long."
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether the email already exists
        cursor.execute(
            "SELECT user_id FROM users WHERE email = %s",
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:
            return jsonify({
                "message": "This email is already registered."
            }), 409

        # Create the business
        cursor.execute("""
            INSERT INTO businesses (business_name, email)
            VALUES (%s, %s)
        """, (business_name, email))

        business_id = cursor.lastrowid

        # Securely hash the password
        password_hash = generate_password_hash(password)

        # Create the user linked to the new business
        cursor.execute("""
            INSERT INTO users (
                business_id,
                full_name,
                email,
                password_hash
            )
            VALUES (%s, %s, %s, %s)
        """, (
            business_id,
            full_name,
            email,
            password_hash
        ))

        connection.commit()

        return jsonify({
            "message": "Registration successful!",
            "business_id": business_id
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        print("Registration error:", error)

        return jsonify({
            "message": "Registration failed. Please try again."
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()



#Login



@app.route("/login")
def login_page():
    project_folder = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..")
    )
    return send_from_directory(project_folder, "login.html")

@app.route("/api/check-session")
@login_required
def check_session():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"logged_in": False}), 401

    return jsonify({
        "logged_in": True,
        "user_id": user_id
    }), 200




@app.route("/style.css")
def serve_css():
    project_folder = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..")
    )
    return send_from_directory(project_folder, "style.css")




@app.route("/dashboard")
@login_required

def dashboard_page():
    project_folder = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..")
    )
    return send_from_directory(project_folder, "index.html")


        # USER LOGIN


        
        
@app.route("/api/login", methods=["POST"])
def login_user():
    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify({"message": "Invalid login details."}), 400

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    if not email or not password:
        return jsonify({"message": "Email and password are required."}), 400

    connection = get_connection()
    cursor = connection.cursor(dictionary=True, buffered=True)

    try:
        cursor.execute(
            "SELECT * FROM users WHERE email = %s",
            (email,)      
         )
        

        user = cursor.fetchone()

        if not user:
            return jsonify({"message": "Invalid email or password."}), 401

        if not check_password_hash(user["password_hash"], password):
            return jsonify({"message": "Invalid email or password."}), 401
        session.clear()
        session["user_id"] = user["user_id"] 


        return jsonify({

            "message": "Login successful.",
            "user_id": user["user_id"],
            "business_id": user["business_id"],
            "full_name": user["full_name"],
            "email": user["email"]
        }), 200

    except Exception as e:
        print("Login error:", e)
        return jsonify({"message": "Login failed."}), 500

    finally:
        cursor.close()
        connection.close()

# START FLASK SERVER



if __name__ == "__main__":
    app.run(debug=True)

