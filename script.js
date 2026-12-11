// CHECK IF USER IS LOGGED IN

let loggedInUser = localStorage.getItem("user_id");

if (!loggedInUser){
    window.location.href = "login.html";
}


// GET DASHBOARD ELEMENTS



let totalSales = document.getElementById("totalSales");
let totalExpenses = document.getElementById("totalExpenses");
let profit = document.getElementById("profit");
let productCount = document.getElementById("productCount");



// SALES ELEMENTS


let saleName = document.getElementById("saleName");
let saleAmount = document.getElementById("saleAmount");
let saleQuantity = document.getElementById("saleQuantity");
let addSale = document.getElementById("addSale");
let salesList = document.getElementById("salesList");


// PDF ELEMENTS

let downloadpdf = document.getElementById("downloadpdf");


// EXPENSE ELEMENTS
let expenseName = document.getElementById("expenseName");
let expenseAmount = document.getElementById("expenseAmount");
let addExpense = document.getElementById("addExpense");
let expensesList = document.getElementById("expensesList");



// INVENTORY ELEMENTS


let productName = document.getElementById("productName");
let productQuantity = document.getElementById("productQuantity");
let productPrice  =document.getElementById("productPrice");
let addProduct = document.getElementById("addProduct");
let inventoryList = document.getElementById("inventoryList");



// STARTING BUSINESS VALUES


let sales = Number(localStorage.getItem("sales")) || 0;

let salesHistory =
    JSON.parse(localStorage.getItem("salesHistory")) || [];

let expenses = Number(localStorage.getItem("expenses")) || 0;

let expensesHistory =
    JSON.parse(localStorage.getItem("expensesHistory")) || [];

let inventory =
    JSON.parse(localStorage.getItem("inventory")) || [];

let products = inventory.length;

let businessProfit = 0;

function getTodayDate() {

    let today = new Date();

    let year = today.getFullYear();

    let month = String(today.getMonth() + 1).padStart(2, "0");

    let day = String(today.getDate()).padStart(2, "0");

    return year + "-" + month + "-" + day;

}



// SAVE BUSINESS DATA
function saveSales() {

    localStorage.setItem("sales", sales);

    localStorage.setItem(
        "salesHistory",
        JSON.stringify(salesHistory)
    );

}

function saveExpenses() {

    localStorage.setItem("expenses", expenses);

    localStorage.setItem(
        "expensesHistory",
        JSON.stringify(expensesHistory)
    );

}

function saveInventory() {

    localStorage.setItem(
        "inventory",
        JSON.stringify(inventory)
    );

}


// SALES PERFORMANCE CHART


let salesChartCanvas = document.getElementById("salesChart");

let salesChart = null;

if (salesChartCanvas && typeof Chart !== "undefined") {

    salesChart = new Chart(salesChartCanvas, {

        type: "bar",

        data: {

            labels: ["Sales", "Expenses", "Profit"],

            datasets: [{

                label: "Business Performance (KSh)",

                data: [
                    sales,
                    expenses,
                    sales - expenses
                ],

                backgroundColor: [
                    "blue",
                    "orange",
                    "green"
                ]

            }]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false

        }

    });

}


// UPDATE CHART

function updateSalesChart() {

    if (!salesChart) {
        return;
    }
    salesChart.data.datasets[0].data = [

        sales,
        expenses,
        sales - expenses

    ];

    salesChart.update();

}



// UPDATE DASHBOARD

function updateDashboard() {

    businessProfit = sales - expenses;

    totalSales.textContent = "KSh " + sales;

    totalExpenses.textContent = "KSh " + expenses;

    profit.textContent = "KSh " + businessProfit;

    productCount.textContent = products;

    updateSalesChart();

    updateDailyReport();
    

}
function updateDailyReport() {

    let today = getTodayDate();

    // GET TODAY'S SALES

    let todaySales = salesHistory.filter(function(item) {
        return item.date === today;
    });


    // CALCULATE TODAY'S SALES

    let dailySalesAmount = todaySales.reduce(function(total, item) {

        return total + Number(item.amount);

    }, 0);


    // GET TODAY'S EXPENSES

    let todayExpenses = expensesHistory.filter(function(item) {
        return item.date === today;
    });


    // CALCULATE TODAY'S EXPENSES

    let dailyExpensesAmount = todayExpenses.reduce(function(total, item) {

        return total + Number(item.amount);

    }, 0);


    // CALCULATE TODAY'S PROFIT

    let dailyProfitAmount = dailySalesAmount - dailyExpensesAmount;


    // DISPLAY DAILY REPORTS

    document.getElementById("dailySales").textContent =
        "KSh " + dailySalesAmount;

    document.getElementById("dailyProfit").textContent =
        "KSh " + dailyProfitAmount;

    document.getElementById("dailySalesCount").textContent =
        todaySales.length;

}


// DISPLAY INVENTORY


function renderInventory() {

    inventoryList.innerHTML = "";

    inventory.forEach(function(item, index) {

        let li = document.createElement("li");

        if (item.quantity <= 5) {

            li.textContent =
                item.name + " - Low Stock: " + item.quantity +
                " - KSh " + Number(item.price || 0).toLocaleString();
            li.style.color = "red";

        } else {

            li.textContent =
               item.name + " - In Stock: " + item.quantity +
                " - KSh " + Number(item.price || 0).toLocaleString();
            li.style.color = "green";

        }

        // EDIT PRODUCT

   let editButton = document.createElement("button");

   editButton.textContent = "Edit";

    editButton.addEventListener("click", async function() {

    let newName = prompt("Enter product name:", item.name);

    if (newName === null) {
        return;
    }

    let newQuantity = prompt("Enter available quantity:", item.quantity);

    if (newQuantity === null) {
        return;
    }

    let newPrice = prompt("Enter selling price:", item.price);

    if (newPrice === null) {
        return;
    }

    // VALIDATE INPUTS

newName = newName.trim();
newQuantity = Number(newQuantity);
newPrice = Number(newPrice);

if (
    newName === "" ||
    !Number.isInteger(newQuantity) ||
    newQuantity < 0 ||
    !Number.isFinite(newPrice) ||
    newPrice < 0
) {
    alert("Please enter valid product details.");
    return;
}

// UPDATE PRODUCT IN MYSQL

try {

    const response = await fetch(
        "http://127.0.0.1:5000/api/products/" + item.product_id,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                business_id: 1,
                name: newName,
                quantity: newQuantity,
                price: newPrice
            })
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Could not update product");
    }

    // UPDATE FRONTEND INVENTORY

    item.name = newName;
    item.quantity = newQuantity;
    item.price = newPrice;

    saveInventory();
    renderInventory();
    updateDashboard();

    alert("Product updated successfully!");

} catch (error) {

    console.log("Edit product error:", error);
    alert(error.message);

}

  });


        // DELETE PRODUCT

        let deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", async function() {

        let confirmDelete = confirm(
        "Are you sure you want to delete " + item.name + "?"
       );

       if (!confirmDelete) {
        return;
       }

       try {

        const response = await fetch(
            "http://127.0.0.1:5000/api/products/" + item.product_id,
            {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    business_id: 1
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to delete product");
        }

        inventory.splice(index, 1);

        products = inventory.length;

        saveInventory();
        renderInventory();
        updateDashboard();

        alert("Product deleted successfully!");

    } catch (error) {

        console.log("Delete product error:", error);
        alert(error.message);

    }

});

        li.appendChild(deleteButton);
        inventoryList.appendChild(li);

    });

}




// ADD PRODUCTS

if (addProduct) {

addProduct.addEventListener("click", async function() {

    let name = productName.value.trim();
    let price = Number(productPrice.value);
    let amount = Number(productQuantity.value);

    // VALIDATION
    if (
        name === "" ||
        productQuantity.value === "" ||
        productPrice.value === "" ||
        !Number.isFinite(amount) ||
        !Number.isInteger(amount) ||
        amount <= 0 ||
        !Number.isFinite(price) ||
        price < 0
    ) {
        alert("Please enter a valid product name, quantity and price.");
        return;
    }

    // CHECK IF PRODUCT ALREADY EXISTS
    let existingProduct = inventory.find(function(item) {
        return item.name.toLowerCase() === name.toLowerCase();
    });

    // CALCULATE NEW QUANTITY
    let newQuantity = amount;

    if (existingProduct) {
        newQuantity = existingProduct.quantity + amount;
    }

    // SAVE PRODUCT TO BACKEND
    try {

        const response = await fetch("http://127.0.0.1:5000/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                quantity: newQuantity,
                business_id: 1,
                price: price
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to save product");
        }

        // UPDATE EXISTING PRODUCT
        if (existingProduct) {

            existingProduct.quantity = newQuantity;
            existingProduct.price = price;
            existingProduct.product_id = result.product_id;

        } else {

            // ADD NEW PRODUCT
            inventory.push({
                product_id: result.product_id,
                name: name,
                quantity: newQuantity,
                price: price
            });

        }

        // UPDATE DASHBOARD
        products = inventory.length;

        saveInventory();
        renderInventory();
        updateDashboard();

        // CLEAR INPUTS
        productName.value = "";
        productQuantity.value = "";
        productPrice.value = "";

        alert("Product saved successfully!");

    } catch (error) {

        console.log("Product error:", error);
        alert("Could not save product. Please try again.");

    }

});

// ADD SALES

// RECORD SALES IN MYSQL

addSale.addEventListener("click", async function() {

    let name = saleName.value.trim();
    let amount = Number(saleAmount.value);
    let quantity = Number(saleQuantity.value);

    // VALIDATE INPUTS
    if (
        name === "" ||
        saleAmount.value === "" ||
        saleQuantity.value === "" ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
    ) {
        alert("Please enter valid sale details.");
        return;
    }

    // FIND PRODUCT
    let existingProduct = inventory.find(function(item) {
        return item.name && item.name.toLowerCase() === name.toLowerCase();
    });

    if (!existingProduct) {
        alert("This product is not in your inventory.");
        return;
    }

    if (!existingProduct.product_id) {
        alert("This product is missing a valid product ID.");
        return;
    }

    // CHECK STOCK
    if (!Number.isFinite(Number(existingProduct.quantity)) ||
        Number(existingProduct.quantity) < quantity) {
        alert("Not enough stock available!");
        return;
    }

    // SEND SALE TO FLASK
    try {

        const response = await fetch(
            "http://127.0.0.1:5000/api/sales",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    business_id: 1,
                    product_id: existingProduct.product_id,
                    quantity: quantity,
                    amount: amount,
                    sale_date: getTodayDate()
                })
            }
        );

        const result = await response.json().catch(function() {
            return {};
        });

        if (!response.ok) {
            throw new Error(result.message || result.error || "Failed to record sale");
        }

        // REDUCE FRONTEND STOCK
        existingProduct.quantity = Number(existingProduct.quantity) - quantity;

        // RECORD SALE IN FRONTEND HISTORY
        let newSale = {
            sale_id: result.sale_id,
            product_id: existingProduct.product_id,
            name: existingProduct.name,
            amount: amount,
            quantity: quantity,
            productName: existingProduct.name,
            date: getTodayDate()
        };

        salesHistory.push(newSale);

        // RECALCULATE TOTALS FROM HISTORY TO PREVENT STALE VALUES
        sales = salesHistory.reduce(function(total, sale) {
            return total + (Number(sale.amount) || 0);
        }, 0);

        saveInventory();
        saveSales();

        // UPDATE DISPLAY
        renderSalesHistory();
        renderInventory();
        updateDashboard();

        // CLEAR INPUTS
        saleName.value = "";
        saleAmount.value = "";
        saleQuantity.value = "";

        alert("Sale recorded successfully!");

    } catch (error) {

        console.log("Sales error:", error);

        alert(error.message || "Could not record sale.");

    }

});


// DISPLAY SALES HISTORY


function renderSalesHistory() {

    salesList.innerHTML = "";

    salesHistory.forEach(function(item, index) {

        let li = document.createElement("li");

        li.textContent =
          item.name + " X " + item.quantity +
          " - KSh " + item.amount + " ";

        // EDIT SALE
        let editButton = document.createElement("button");

editButton.textContent = "Edit";

editButton.addEventListener("click", async function() {

    let newName = prompt(
        "Enter product name:",
        item.productName || item.name
    );

    if (newName === null || newName.trim() === "") {
        return;
    }

    newName = newName.trim();

    // FIND NEW PRODUCT


    let selectedProduct = inventory.find(function(product) {
        return product.name.toLowerCase() === newName.toLowerCase();
    });

    if (!selectedProduct) {
        alert("This product is not in your inventory.");
        return;
    }

    // NEW QUANTITY

    let newQuantity = Number(
        prompt("Enter new quantity:", item.quantity)
    );

    if (!Number.isInteger(newQuantity) || newQuantity <= 0) {
        alert("Please enter a valid quantity.");
        return;
    }

    // NEW AMOUNT

    let newAmount = Number(
        prompt("Enter new sale amount:", item.amount)
    );

    if (!Number.isFinite(newAmount) || newAmount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    // FIND ORIGINAL PRODUCT

    let oldProduct = inventory.find(function(product) {
        return product.name === item.productName;
    });

    // CHECK AVAILABLE STOCK

    let availableStock = selectedProduct.quantity;

    if (oldProduct === selectedProduct) {
        availableStock += item.quantity;
    }

    if (availableStock < newQuantity) {
        alert("Not enough stock available!");
        return;
    }

    // UPDATE SALE IN MYSQL FIRST

    try {

        const response = await fetch(
            `http://127.0.0.1:5000/api/sales/${item.sale_id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    business_id: 1,
                    product_id: selectedProduct.product_id,
                    quantity: newQuantity,
                    amount: newAmount,
                    sale_date: item.date
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Could not update sale.");
            return;
        }

        // UPDATE FRONTEND STOCK AFTER DATABASE SUCCESS

        if (oldProduct && oldProduct !== selectedProduct) {
            oldProduct.quantity += item.quantity;
        }

        selectedProduct.quantity = availableStock - newQuantity;

        // UPDATE SALE

        item.name = selectedProduct.name;
        item.productName = selectedProduct.name;
        item.product_id = selectedProduct.product_id;
        item.quantity = newQuantity;
        item.amount = newAmount;

        // RECALCULATE SALES

        sales = salesHistory.reduce(function(total, sale) {
            return total + Number(sale.amount);
        }, 0);

        saveSales();
        saveInventory();

        renderSalesHistory();
        renderInventory();

        updateDailyReport();
        updateDashboard();

        alert("Sale updated successfully!");

    } catch (error) {

        console.log("Error updating sale:", error);
        alert("Could not connect to the server.");

    }

});

li.appendChild(editButton);


       
        // DELETE SALE

       
        let deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async function() {

            let confirmDelete = confirm("Delete this sale?");

            if (!confirmDelete) {
                return;
            }

            try {

                const response = await fetch(
                    `http://127.0.0.1:5000/api/sales/${item.sale_id}`,
                    {
                        method: "DELETE",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            business_id: 1
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    alert(result.error || result.message || "Could not delete sale.");
                    return;
                }

                // RESTORE PRODUCT STOCK
                let product = inventory.find(function(p) {
                    return p.product_id === item.product_id;
                });

                if (!product) {
                    product = inventory.find(function(p) {
                        return p.name === (item.productName || item.name);
                    });
                }

                if (product) {
                    product.quantity += Number(item.quantity) || 0;
                }

                // REMOVE SALE FROM LOCAL HISTORY
                salesHistory.splice(index, 1);

                // RECALCULATE TOTAL SALES
                sales = salesHistory.reduce(function(total, sale) {
                    return total + Number(sale.amount);
                }, 0);

                saveSales();
                saveInventory();

                renderSalesHistory();
                renderInventory();
                updateDashboard();
                updateDailyReport();

                alert("Sale deleted successfully!");

            } catch (error) {
                console.log("Error deleting sale:", error);
                alert("Could not connect to the server.");
            }
        });

        li.appendChild(deleteButton);

        //display sale in sales history
        salesList.appendChild(li);


    });

}



// ADD EXPENSES


// ADD EXPENSES TO MYSQL

addExpense.addEventListener("click", async function() {

    let name = expenseName.value.trim();

    let amount = Number(expenseAmount.value);

    if (
        name === "" ||
        expenseAmount.value === "" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        alert("Enter a valid expense.");

        return;

    }

    // CREATE EXPENSE OBJECT


    let newExpense = {

        name: name,
        amount: amount,
        date: getTodayDate(),
        business_id: 1

    };

    try {

        // SEND EXPENSE TO FLASK

        const response = await fetch("http://127.0.0.1:5000/api/expenses", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(newExpense)

        });

        const result = await response.json();

        if (!response.ok) {

            throw new Error(result.message || "Failed to save expense");

        }

        // UPDATE FRONTEND AFTER SUCCESSFUL DATABASE SAVE

        newExpense.expense_id = result.expense_id;

        expensesHistory.push(newExpense);

        expenses += amount;

        saveExpenses();

        renderExpensesHistory();

        updateDashboard();

        updateDailyReport();

        // CLEAR INPUTS

        expenseName.value = "";

        expenseAmount.value = "";

        alert("Expense saved successfully!");

        console.log("Expense saved:", result);

    } catch (error) {

        console.log("Error saving expense:", error);

        alert("Could not save expense. Please try again.");

    }

});



// DISPLAY EXPENSE HISTORY


function renderExpensesHistory() {

    expensesList.innerHTML = "";

    expensesHistory.forEach(function(item, index) {

        let li = document.createElement("li");

        li.textContent =
            item.name + " - KSh " + item.amount + " ";

        // EDIT EXPENSE
       let editButton = document.createElement("button");

       editButton.textContent = "Edit";

       editButton.addEventListener("click", async function() {

        let newName = prompt("Enter expense name:", item.name);

        if (newName === null || newName.trim() === "") {
          return;
       }

       let newAmount = Number(
        prompt("Enter new amount:", item.amount)
       );

       if (!Number.isFinite(newAmount) || newAmount <= 0) {
        alert("Enter a valid amount.");
         return;
      }

      try {

        // UPDATE EXPENSE IN MYSQL
        const response = await fetch(
    `http://127.0.0.1:5000/api/expenses/${item.expense_id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: newName.trim(),
                    amount: newAmount
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || result.message || "Could not update expense.");
            return;
        }

        // UPDATE FRONTEND AFTER DATABASE SUCCESS
        item.name = newName.trim();
        item.amount = newAmount;

        // RECALCULATE TOTAL EXPENSES
        expenses = expensesHistory.reduce(function(total, expense) {
            return total + Number(expense.amount);
        }, 0);

           saveExpenses();

           renderExpensesHistory();

           updateDashboard();

           updateDailyReport();

           alert("Expense updated successfully!");

    } catch (error) {

        console.log("Error updating expense:", error);

        alert("Could not connect to the server.");

    }

});

li.appendChild(editButton);
       

        // DELETE EXPENSE


let deleteButton = document.createElement("button");

deleteButton.textContent = "Delete";

deleteButton.addEventListener("click", async function() {

    if (!confirm("Delete this expense?")) {
        return;
    }

    try {

        // DELETE EXPENSE FROM MYSQL
        const response = await fetch(
            `http://127.0.0.1:5000/api/expenses/${item.expense_id}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || result.message || "Could not delete expense.");
            return;
        }

        // REMOVE EXPENSE FROM FRONTEND
        expensesHistory.splice(index, 1);

        // RECALCULATE TOTAL EXPENSES
        expenses = expensesHistory.reduce(function(total, expense) {
            return total + Number(expense.amount);
        }, 0);

        // SAVE AND UPDATE DISPLAY
        saveExpenses();

        renderExpensesHistory();

        updateDashboard();

        updateDailyReport();

        alert("Expense deleted successfully!");

    } catch (error) {

        console.log("Error deleting expense:", error);

        alert("Could not connect to the server.");

    }

});

li.appendChild(deleteButton);

expensesList.appendChild(li);
    });

}





// LOAD SAVED DATA WHEN PAGE OPENS



renderInventory();

renderSalesHistory();

renderExpensesHistory();

updateDashboard();

//VIEW REPORT



let startDate = document.getElementById("startDate");
let endDate = document.getElementById("endDate");
let viewReport = document.getElementById("viewReport");
let downloadPdf = document.getElementById("downloadpdf");

viewReport.addEventListener("click", function() {

    let start = startDate.value;
    let end = endDate.value;

    if (start === "" || end === "") {
        alert("Please select both start and end dates.");
        return;
    }

    // SAVE SELECTED DATE RANGE
    localStorage.setItem("savedReportStartDate", start );
    localStorage.setItem("savedReportEndDate", end)

    if (start > end) {
        alert("Start date cannot be later than end date.");
        return;
    }

    // GET SALES WITHIN THE SELECTED DATE RANGE

    let selectedSales = salesHistory.filter(function(item) {
        return item.date >= start && item.date <= end;
    });

    // GET EXPENSES WITHIN THE SELECTED DATE RANGE

    let selectedExpenses = expensesHistory.filter(function(item) {
        return item.date >= start && item.date <= end;
    });

    // CALCULATE TOTAL SALES


    let totalSelectedSales = selectedSales.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    // CALCULATE TOTAL EXPENSES

    let totalSelectedExpenses = selectedExpenses.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    // CALCULATE PROFIT

    let totalSelectedProfit = totalSelectedSales - totalSelectedExpenses;

    // DISPLAY RESULTS


    document.getElementById("selectedDateSales").textContent =
        "KSh " + totalSelectedSales.toLocaleString();

    document.getElementById("selectedDateExpenses").textContent =
        "KSh " + totalSelectedExpenses.toLocaleString();

    document.getElementById("selectedDateProfit").textContent =
        "KSh " + totalSelectedProfit.toLocaleString();

    document.getElementById("selectedDateSalesCount").textContent =
        selectedSales.length;

});
//RESTORE DATE RANGE REPORT AFTER REFRESH

let savedReportStartDate =
  localStorage.getItem("savedReportStartDate");

let savedReportEndDate =
localStorage.getItem("savedReportEndDate") ;

if (savedReportStartDate && savedReportEndDate) {

    startDate.value = savedReportStartDate;
    endDate.value =  savedReportEndDate;

    viewReport.click();
}


// MONTHLY BUSINESS REPORT

let monthlyReportDate = document.getElementById("monthlyReportDate");
let viewMonthlyReport = document.getElementById("viewMonthlyReport");

function generateMonthlyReport(selectedMonth) {

    if (selectedMonth === "") {
        return;
    }

    // GET SALES FOR SELECTED MONTH

    let monthlySalesRecords = salesHistory.filter(function(item) {
        return item.date.startsWith(selectedMonth);
    });

    // GET EXPENSES FOR SELECTED MONTH

    let monthlyExpensesRecords = expensesHistory.filter(function(item) {
        return item.date.startsWith(selectedMonth);
    });

    // CALCULATE MONTHLY SALES

    let totalMonthlySales = monthlySalesRecords.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    // CALCULATE MONTHLY EXPENSES

    let totalMonthlyExpenses = monthlyExpensesRecords.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    // CALCULATE MONTHLY PROFIT

    let totalMonthlyProfit = totalMonthlySales - totalMonthlyExpenses;

    // DISPLAY RESULTS

    document.getElementById("monthlySales").textContent =
        "KSh " + totalMonthlySales.toLocaleString();

    document.getElementById("monthlyExpenses").textContent =
        "KSh " + totalMonthlyExpenses.toLocaleString();

    document.getElementById("monthlyProfit").textContent =
        "KSh " + totalMonthlyProfit.toLocaleString();

    document.getElementById("monthlySalesCount").textContent =
        monthlySalesRecords.length;

}


// VIEW MONTHLY REPORT BUTTON

viewMonthlyReport.addEventListener("click", function() {

    let selectedMonth = monthlyReportDate.value;

    if (selectedMonth === "") {
        alert("Please select a month.");
        return;
    }

    // SAVE SELECTED MONTH

    localStorage.setItem("savedMonthlyReportDate", selectedMonth);

    // GENERATE REPORT

    generateMonthlyReport(selectedMonth);

});


// RESTORE MONTHLY REPORT AFTER REFRESH

let savedMonthlyReportDate =
    localStorage.getItem("savedMonthlyReportDate");

if (savedMonthlyReportDate) {

    monthlyReportDate.value = savedMonthlyReportDate;

    generateMonthlyReport(savedMonthlyReportDate);

}

// GENERATE PDF REPORT FOR DATE RANGE

downloadPdf.addEventListener("click", function() {

    let start = startDate.value;
    let end = endDate.value;

    if (start === "" || end === "") {
        alert("Please select both start and end dates first.");
        return;
    }

    if (start > end) {
        alert("Start date cannot be later than end date.");
        return;
    }

    // GET SALES

    let selectedSales = salesHistory.filter(function(item) {
        return item.date >= start && item.date <= end;
    });

    // GET EXPENSES

    let selectedExpenses = expensesHistory.filter(function(item) {
        return item.date >= start && item.date <= end;
    });

    // CALCULATE TOTALS

    let totalSales = selectedSales.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    let totalExpenses = selectedExpenses.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    let profit = totalSales - totalExpenses;

    // CREATE PDF

    const { jsPDF } = window.jspdf;

    let doc = new jsPDF();

    // BRAND HEADER

    doc.setFillColor(76, 29, 149);
    doc.rect(0, 0, 210, 38, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");

    let savedBusinessName =
       localStorage.getItem("businessName") || "My Business";

businessNameInput.value = savedBusinessName;
    doc.text(savedBusinessName.toUpperCase(), 15, 17);

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");

    doc.text("BUSINESS FINANCIAL REPORT", 15, 27);

    // REPORT PERIOD

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(11);

    doc.text("Report Period: " + start + " to " + end, 15, 50);

    // FINANCIAL SUMMARY

    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");

    doc.text("Financial Summary", 15, 65);

    doc.autoTable({

        startY: 72,

        head: [["Description", "Amount"]],

        body: [
            ["Total Sales", "KSh " + totalSales.toLocaleString()],
            ["Total Expenses", "KSh " + totalExpenses.toLocaleString()],
            ["Net Profit", "KSh " + profit.toLocaleString()],
            ["Number of Sales", selectedSales.length]
        ],

        theme: "grid",

        headStyles: {
            fillColor: [76, 29, 149]
        },

        styles: {
            fontSize: 10,
            cellPadding: 4
        }
    });

    // SALES TRANSACTIONS

    let salesStartY = doc.lastAutoTable.finalY + 15;

    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");

    doc.text("Sales Transactions", 15, salesStartY);

    doc.autoTable({

        startY: salesStartY + 7,

        head: [["Date", "Product", "Quantity", "Amount"]],

        body: selectedSales.map(function(item) {
            return [
                item.date,
                item.productName || item.name || "Product",
                item.quantity || 1,
                "KSh " + Number(item.amount).toLocaleString()
            ];
        }),

        theme: "striped",

        headStyles: {
            fillColor: [76, 29, 149]
        },

        styles: {
            fontSize: 9
        }
    });

    // EXPENSE TRANSACTIONS


    let expensesStartY = doc.lastAutoTable.finalY + 15;

    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");

    doc.text("Expense Transactions", 15, expensesStartY);

    doc.autoTable({

        startY: expensesStartY + 7,

        head: [["Date", "Expense Description", "Amount"]],

        body: selectedExpenses.map(function(item) {
            return [
                item.date,
                item.name,
                "KSh " + Number(item.amount).toLocaleString()
            ];
        }),

        theme: "striped",

        headStyles: {
            fillColor: [76, 29, 149]
        },

        styles: {
            fontSize: 9
        }
    });

    // PROFESSIONAL PAGE FOOTER
    

    let pageCount = doc.internal.getNumberOfPages();

    let reportBusinessName =
        localStorage.getItem("businessName") || "My Business";

    for (let i = 1; i <= pageCount; i++) {

        doc.setPage(i);

        // FOOTER LINE

        doc.setDrawColor(210, 210, 210);
        doc.setLineWidth(0.3);

        doc.line(15, 278, 195, 278);

        // BUSINESS NAME

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(76, 29, 149);

        doc.text(reportBusinessName, 15, 285);

        // GENERATION MESSAGE

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(120, 120, 120);

        doc.text(
            "Generated by Shaaz Business Assistant",
            105,
            285,
            { align: "center" }
        );

        // PAGE NUMBER

        doc.text(
            "Page " + i + " of " + pageCount,
            195,
            285,
            { align: "right" }
        );
    }

    // DOWNLOAD PDF

    doc.save("Shaaz-Financial-Report-" + start + "-to-" + end + ".pdf");

});

// BUSINESS NAME SETTINGS


let businessName = document.getElementById("businessName");
let saveBusinessName = document.getElementById("saveBusinessName");

// LOAD SAVED BUSINESS NAME

businessName.value = localStorage.getItem("businessName") || "";

// SAVE BUSINESS NAME

saveBusinessName.addEventListener("click", function() {

    let name = businessName.value.trim();

    if (name === "") {
        alert("Please enter your business name.");
        return;
    }

    localStorage.setItem("businessName", name);

    alert("Business name saved successfully!");

});


 // FETCH SALES FROM FLASK API


async function fetchSales() {

    try {

        const response = await fetch("http://127.0.0.1:5000/api/sales", {
    credentials: "include"
});
        if (!response.ok) {
            throw new Error("Failed to fetch sales");
        }

        const salesData = await response.json();

        salesHistory = salesData.map(function(item) {

            return {
                sale_id: item.sale_id,
                product_id: item.product_id,
                name: item.product_name,
                amount: Number(item.amount),
                quantity: Number(item.quantity),
                productName: item.product_name,
                date: new Date(item.sale_date).toISOString().slice(0, 10)
            };

        });

        sales = salesHistory.reduce(function(total, item) {
            return total + item.amount;
        }, 0);

        saveSales();

        renderSalesHistory();

        updateDashboard();

        updateDailyReport();

        console.log("Sales loaded into dashboard:", salesHistory);

    } catch (error) {

        console.log("Error fetching sales:", error);

    }

}


//FETCH PRODUCTS FROM FLASK API

async function fetchProducts() {

    try {

        const response = await
        fetch("http://127.0.0.1:5000/api/products");

        if (!response.ok) {
            throw new Error("Failed to fetch products");
        }

        const productsData = await response.json();

        inventory = productsData.map(function(item) {
            return {
                product_id: item.product_id,
                name: item.product_name|| item.name,
                quantity: Number(item.quantity),
                price: Number(item.price)
            };
        });

        products = inventory.length;

        saveInventory();
        renderInventory();

        console.log("Inventory loaded from MySQL:", inventory);

    } catch (error) {

        console.log("Error fetching products:", error);

    }

}

//FETCH EXPENSES FROM FLASK API

async function fetchExpenses() {

    try {

        const response = await fetch("http://127.0.0.1:5000/api/expenses");

        if (!response.ok) {
            throw new Error("Failed to fetch expenses");
        }

        const expensesData = await response.json();

        
expensesHistory = expensesData.map(function(item) {

    let parsedDate = item.expence_date
        ? new Date(item.expence_date)
        : null;

    let formattedDate = "";

    if (parsedDate && !Number.isNaN(parsedDate.getTime())) {

        formattedDate = parsedDate.toISOString().slice(0, 10);

    } else {

        console.warn("Invalid expense date:", item);

    }

    return {
        expense_id: item.expense_id,
        name: item.expense_name,
        amount: Number(item.amount),
        date: formattedDate
    };

});

        expenses = expensesHistory.reduce(function(total, item) {
            return total + item.amount;
        }, 0);

        saveExpenses();
        renderExpensesHistory();
        updateDashboard();
        updateDailyReport();

        console.log("Expenses loaded into from MySQL:", expensesHistory);

    } catch (error) {

        console.log("Error fetching expenses:", error);

    }

}

fetchSales();
fetchProducts();
fetchExpenses();




// MONTHLY COMPARISON REPORT

function generateMonthComparison() {

    let monthOne = document.getElementById("compareMonth1").value;
    let monthTwo = document.getElementById("compareMonth2").value;

    // GET SALES FOR SELECTED MONTHS

    let monthOneSales = salesHistory.filter(function(item) {
        return item.date.startsWith(monthOne);
    });

    let monthTwoSales = salesHistory.filter(function(item) {
        return item.date.startsWith(monthTwo);
    });

    // GET EXPENSES FOR SELECTED MONTHS

    let monthOneExpenses = expensesHistory.filter(function(item) {
        return item.date.startsWith(monthOne);
    });

    let monthTwoExpenses = expensesHistory.filter(function(item) {
        return item.date.startsWith(monthTwo);
    });

    // CALCULATE TOTAL SALES

    let monthOneSalesTotal = monthOneSales.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    let monthTwoSalesTotal = monthTwoSales.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    // CALCULATE TOTAL EXPENSES

    let monthOneExpensesTotal = monthOneExpenses.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    let monthTwoExpensesTotal = monthTwoExpenses.reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

    // CALCULATE PROFIT

    let monthOneProfit = monthOneSalesTotal - monthOneExpensesTotal;
    let monthTwoProfit = monthTwoSalesTotal - monthTwoExpensesTotal;

    // CALCULATE DIFFERENCES

    let salesDifference = monthTwoSalesTotal - monthOneSalesTotal;
    let expensesDifference = monthTwoExpensesTotal - monthOneExpensesTotal;
    let profitDifference = monthTwoProfit - monthOneProfit;

    // SALES PERFORMANCE

    let salesMessage;

    if (salesDifference > 0) {
        salesMessage = `Sales increased by KSh ${salesDifference.toLocaleString()}.`;
    } else if (salesDifference < 0) {
        salesMessage = `Sales decreased by KSh ${Math.abs(salesDifference).toLocaleString()}.`;
    } else {
        salesMessage = "Sales remained the same.";
    }

    // EXPENSES PERFORMANCE

    let expensesMessage;

    if (expensesDifference > 0) {
        expensesMessage = `Expenses increased by KSh ${expensesDifference.toLocaleString()}.`;
    } else if (expensesDifference < 0) {
        expensesMessage = `Expenses decreased by KSh ${Math.abs(expensesDifference).toLocaleString()}.`;
    } else {
        expensesMessage = "Expenses remained the same.";
    }

    // PROFIT PERFORMANCE


    let profitMessage;

    if (profitDifference > 0) {
        profitMessage = `Profit increased by KSh ${profitDifference.toLocaleString()}.`;
    } else if (profitDifference < 0) {
        profitMessage = `Profit decreased by KSh ${Math.abs(profitDifference).toLocaleString()}.`;
    } else {
        profitMessage = "Profit remained the same.";
    }

    // SALES COUNTS

    let monthOneSalesCount = monthOneSales.length;
    let monthTwoSalesCount = monthTwoSales.length;

    // DISPLAY RESULTS

    document.getElementById("comparisonSales").innerHTML =
        `Sales: KSh ${monthOneSalesTotal.toLocaleString()}`;

    document.getElementById("comparisonExpenses").innerHTML =
        `Expenses: KSh ${monthOneExpensesTotal.toLocaleString()}`;

    document.getElementById("comparisonProfit").innerHTML =
        `Profit: KSh ${monthOneProfit.toLocaleString()}`;

    // READABLE MONTH NAMES


    let monthOneName = new Date(monthOne + "-01").toLocaleString("en-KE", {
        month: "long",
        year: "numeric"
    });

    let monthTwoName = new Date(monthTwo + "-01").toLocaleString("en-KE", {
        month: "long",
        year: "numeric"
    });

    // DISPLAY COMPARISON DETAILS

    document.getElementById("comparisonDetails").innerHTML = `
        <h3>${monthOneName}</h3>
        <p>Total Sales: KSh ${monthOneSalesTotal.toLocaleString()}</p>
        <p>Total Expenses: KSh ${monthOneExpensesTotal.toLocaleString()}</p>
        <p>Profit: KSh ${monthOneProfit.toLocaleString()}</p>
        <p>Number of Sales: ${monthOneSalesCount}</p>

        <hr>

        <h3>${monthTwoName}</h3>
        <p>Total Sales: KSh ${monthTwoSalesTotal.toLocaleString()}</p>
        <p>Total Expenses: KSh ${monthTwoExpensesTotal.toLocaleString()}</p>
        <p>Profit: KSh ${monthTwoProfit.toLocaleString()}</p>
        <p>Number of Sales: ${monthTwoSalesCount}</p>

        <hr>

        <h3>Performance Summary</h3>
        <p>${salesMessage}</p>
        <p>${expensesMessage}</p>
        <p>${profitMessage}</p>
    `;

    // MONTHLY COMPARISON CHART


    let comparisonCanvas = document.getElementById("comparisonChart");

    if (comparisonCanvas && typeof Chart !== "undefined") {

        if (window.monthComparisonChart) {
            window.monthComparisonChart.destroy();
        }

        window.monthComparisonChart = new Chart(comparisonCanvas, {

            type: "bar",

            data: {

                labels: [monthOneName, monthTwoName],

                datasets: [

                    {
                        label: "Sales",
                        data: [monthOneSalesTotal, monthTwoSalesTotal],
                        backgroundColor: "rgba(34, 197, 94, 0.7)",
                        borderColor: "rgb(34, 197, 94)",
                        borderWidth: 1,
                        borderRadius: 5
                    },

                    {
                        label: "Expenses",
                        data: [monthOneExpensesTotal, monthTwoExpensesTotal],
                        backgroundColor: "rgba(249, 115, 22, 0.7)",
                        borderColor: "rgb(249, 115, 22)",
                        borderWidth: 1,
                        borderRadius: 5
                    },

                    {
                        label: "Profit",
                        data: [monthOneProfit, monthTwoProfit],
                        backgroundColor: "rgba(59, 130, 246, 0.7)",
                        borderColor: "rgb(59, 130, 246)",
                        borderWidth: 1,
                        borderRadius: 5
                    }

                ]

            },

            options: {
                responsive: true,
                maintainAspectRatio: false
            }

        });

    }

}


// COMPARE MONTHS BUTTON

document.getElementById("compareMonths").addEventListener("click", function() {

    let monthOne = document.getElementById("compareMonth1").value;
    let monthTwo = document.getElementById("compareMonth2").value;

    if (monthOne === "" || monthTwo === "") {
        alert("Please select both months.");
        return;
    }

    if (monthOne === monthTwo) {
        alert("Please select two different months.");
        return;
    }

    // SAVE SELECTED MONTHS


    localStorage.setItem("savedCompareMonth1", monthOne);
    localStorage.setItem("savedCompareMonth2", monthTwo);

    // GENERATE COMPARISON


    generateMonthComparison();

});


// RESTORE COMPARISON AFTER REFRESH

let savedCompareMonth1 = localStorage.getItem("savedCompareMonth1");
let savedCompareMonth2 = localStorage.getItem("savedCompareMonth2");

if (savedCompareMonth1 && savedCompareMonth2) {

    document.getElementById("compareMonth1").value = savedCompareMonth1;
    document.getElementById("compareMonth2").value = savedCompareMonth2;

    generateMonthComparison();

}



//BUSINESS SETTINGS


let businessNameInput = document.getElementById("businessName");
let businessPhoneInput = document.getElementById("businessPhone");
let businessLocationInput = document.getElementById("businessLocation");

let saveBusinessSettings =
  document.getElementById("saveBusinessSettings");
let settingMessage = document.getElementById("settingMessage");

saveBusinessSettings.addEventListener("click",  async function() {
    let businessName = businessNameInput.value.trim();
    let businessPhone = businessPhoneInput.value.trim();
    let businessLocation = businessLocationInput.value.trim();

    if (businessName === "") {
        alert("Please enter your business name.");
        return;
    }
    // validate phone Number
    let phonePattern = /^(?:\+254|254|0)(?:7|1)\d{8}$/;

    if (businessPhone !== "" && !phonePattern.test(businessPhone)) {
        alert("Please enter a valid Kenyan phone number.");
        return;
    }

    // UPDATE BUSINESS DETAILS IN DATABASE

try {
    const businessId = localStorage.getItem("business_id") || 1; 
    const response = await fetch(
        `http://127.0.0.1:5000/api/business/${businessId}`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                business_name: businessName,
                phone: businessPhone,
                address: businessLocation
            })
        }
    );

    const result = await response.json();

    if (!response.ok) {
        alert(result.message || "Failed to update business details.");
        return;
    }

} catch (error) {

    alert("Could not connect to the server. Please make sure Flask is running.");
    console.error("Error updating business details:", error);
    return;

}


    // SAVE BUSINESS DETAILS
    
    localStorage.setItem("businessName", businessName);
    localStorage.setItem("businessPhone", businessPhone);
    localStorage.setItem("businessLocation", businessLocation);

    let dashboardBusinessName =
        document.getElementById("dashboardBusinessName");
    let dashboardBusinessPhone =
        document.getElementById("dashboardBusinessPhone");
    let dashboardBusinessLocation =
        document.getElementById("dashboardBusinessLocation");

    if (dashboardBusinessName) {
        if ("value" in dashboardBusinessName) {
            dashboardBusinessName.value = businessName;
        } else {
            dashboardBusinessName.textContent = businessName;
        }
        if (dashboardBusinessLocation) {
            dashboardBusinessLocation.textContent = businessLocation;
        }
    }

    if (dashboardBusinessPhone) {
        dashboardBusinessPhone.textContent = businessPhone;
    }

    settingMessage.textContent =
        "Business details saved successfully.";
});

// LOAD SAVED BUSINESS DETAILS

const savedBusinessName = localStorage.getItem("businessName") || "";
const savedBusinessPhone = localStorage.getItem("businessPhone") || "";
const savedBusinessLocation = localStorage.getItem("businessLocation") || "";

businessNameInput.value = savedBusinessName;
businessPhoneInput.value = savedBusinessPhone;
businessLocationInput.value = savedBusinessLocation;

let dashboardBusinessName =
    document.getElementById("dashboardBusinessName");
let dashboardBusinessPhone =
    document.getElementById("dashboardBusinessPhone");
let dashboardBusinessLocation =
    document.getElementById("dashboardBusinessLocation");

if (dashboardBusinessName && savedBusinessName) {
    if ("value" in dashboardBusinessName) {
        dashboardBusinessName.value = savedBusinessName;
    } else {
        dashboardBusinessName.textContent = savedBusinessName;
    }
}
if (dashboardBusinessLocation) {
    dashboardBusinessLocation.textContent = 
    savedBusinessLocation || "Location not set";
}

if (dashboardBusinessPhone && savedBusinessPhone) {
    dashboardBusinessPhone.textContent = savedBusinessPhone;
}

  // LOAD BUSINESS DETAILS FROM DATABASE


async function loadBusinessDetails() {

   try {

    const businessId = localStorage.getItem("business_id");

    const response = await fetch(
        `http://127.0.0.1:5000/api/business/${businessId}`
    );

        const business = await response.json();
        console.log("Response status:", response.status);
        console.log("Response OK:", response.ok);

        if (!response.ok) {
            console.error("Failed to load business details:", business);
            return;
        }

        // Display saved business details
        

        document.getElementById("businessName").value =
            business.business_name || "";

        document.getElementById("businessPhone").value =
            business.phone || "";

        document.getElementById("businessLocation").value =
            business.address || "";

    } catch (error) {

        console.error("Error loading business details:", error);

    }
}

document.addEventListener("DOMContentLoaded", function() {
    loadBusinessDetails();
});

}

//User REGISTRATION

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {


        event.preventDefault();

        const fullName = document.getElementById("fullName").value;
        const businessName = document.getElementById("businessName").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        const registerMessage = document.getElementById("registerMessage");

        try {
            const response = await fetch("http://127.0.0.1:5000/api/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    full_name: fullName,
                    business_name: businessName,
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (!response.ok) {
                registerMessage.textContent = result.message;
                return;
            }
            registerMessage.textContent = "Registration successful! You can now log in.";
            registerForm.reset();

        } catch (error) {
            registerMessage.textContent = "Could not connect to the server.";
            console.error("Registration error:", error);
        }
    });
}
// LOGOUT FUNCTIONALITY
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", function() {
        localStorage.removeItem("user_id");
        localStorage.removeItem("user_name");
        localStorage.removeItem("user_email");
        localStorage.removeItem("business_id");

        window.location.href = "login.html";
    });
}

