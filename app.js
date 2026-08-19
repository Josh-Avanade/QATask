const SAMPLE_CUSTOMERS_DATA = window.SAMPLE_CUSTOMERS || [];
const SAMPLE_ORDERS_DATA = window.SAMPLE_ORDERS || [];
const SAMPLE_ORDER_DETAILS_DATA = window.SAMPLE_ORDER_DETAILS || [];

const customers = SAMPLE_CUSTOMERS_DATA.map((customer) => ({
  customerId: customer.CustomerID,
  companyName: customer.CompanyName,
  country: customer.Country
}));

const orders = SAMPLE_ORDERS_DATA.map((order) => ({
  orderId: String(order.OrderID),
  customerId: order.CustomerID,
  date: new Date(Number(order.OrderDate.match(/\d+/)[0])).toISOString().slice(0, 10),
  total: 0
}));

const orderDetails = SAMPLE_ORDER_DETAILS_DATA.map((item) => ({
  orderId: String(item.OrderID),
  product: item.ProductName,
  quantity: item.Quantity,
  unitPrice: item.UnitPrice,
  discount: item.Discount
}));

function getOrderTotal(orderId) {
  return orderDetails
    .filter((item) => String(item.orderId) === String(orderId))
    .reduce((sum, item) => sum + (item.quantity * item.unitPrice * (1 - item.discount)), 0);
}

orders.forEach((order) => {
  order.total = getOrderTotal(order.orderId);
});

const state = {
  searchTerm: '',
  selectedCustomerId: null,
  selectedOrderId: null
};

const customerSearch = document.getElementById('customerSearch');
const customerCounter = document.getElementById('customerCounter');
const statusMessage = document.getElementById('statusMessage');
const selectedCustomerLabel = document.getElementById('selectedCustomerLabel');
const selectedOrderLabel = document.getElementById('selectedOrderLabel');
const resetButton = document.getElementById('resetBtn');
const customersTbody = document.getElementById('customersTbody');
const ordersTbody = document.getElementById('ordersTbody');
const orderDetailsTbody = document.getElementById('orderDetailsTbody');
const orderTotalLabel = document.getElementById('orderTotalLabel');

function formatCurrency(value) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP'
  }).format(value);
}

function getFilteredCustomers() {
  const term = state.searchTerm.trim().toLowerCase();

  if (!term) {
    return customers;
  }

  return customers.filter((customer) => {
    return [
      customer.customerId,
      customer.companyName,
      customer.country
    ].some((value) => value.toLowerCase().includes(term));
  });
}

function renderCustomers() {
  const filteredCustomers = getFilteredCustomers();
  customerCounter.textContent = `Counter: ${filteredCustomers.length} customer${filteredCustomers.length === 1 ? '' : 's'}`;

  if (!filteredCustomers.length) {
    customersTbody.innerHTML = '<tr><td colspan="3">No customers match the current search.</td></tr>';
    return;
  }

  customersTbody.innerHTML = filteredCustomers
    .map((customer) => {
      const isSelected = customer.customerId === state.selectedCustomerId ? 'is-selected' : '';
      return `
        <tr class="row is-clickable ${isSelected}" data-customer-id="${customer.customerId}">
          <td>${customer.customerId}</td>
          <td>${customer.companyName}</td>
          <td>${customer.country}</td>
        </tr>
      `;
    })
    .join('');
}

function renderOrdersForCustomer(customerId) {
  const matchingOrders = orders.filter((order) => order.customerId === customerId);

  if (!matchingOrders.length) {
    ordersTbody.innerHTML = '<tr><td colspan="3">No orders for this customer.</td></tr>';
    selectedOrderLabel.textContent = 'Selected: none';
    orderDetailsTbody.innerHTML = '<tr><td colspan="4">Select an order to see line items.</td></tr>';
    orderTotalLabel.textContent = 'Order total: £0.00';
    return;
  }

  ordersTbody.innerHTML = matchingOrders
    .map((order) => {
      const isSelected = order.orderId === state.selectedOrderId ? 'is-selected' : '';
      return `
        <tr class="row is-clickable ${isSelected}" data-order-id="${order.orderId}">
          <td>${order.orderId}</td>
          <td>${order.date}</td>
          <td class="right">${formatCurrency(order.total)}</td>
        </tr>
      `;
    })
    .join('');
}

function clearOrderDetails() {
  state.selectedOrderId = null;
  selectedOrderLabel.textContent = 'Selected: none';
  orderDetailsTbody.innerHTML = '<tr><td colspan="4">Select an order to see line items.</td></tr>';
  orderTotalLabel.textContent = 'Order total: £0.00';
}

function renderOrderDetails(orderId) {
  const matchingDetails = orderDetails.filter((item) => String(item.orderId) === String(orderId));

  if (!matchingDetails.length) {
    orderDetailsTbody.innerHTML = '<tr><td colspan="4">No line items found for this order.</td></tr>';
    orderTotalLabel.textContent = 'Order total: £0.00';
    return;
  }

  const total = matchingDetails.reduce((sum, item) => {
    const lineTotal = item.quantity * item.unitPrice * (1 - item.discount);
    return sum + lineTotal;
  }, 0);

  orderDetailsTbody.innerHTML = matchingDetails
    .map((item) => {
      const lineTotal = item.quantity * item.unitPrice * (1 - item.discount);
      return `
        <tr>
          <td>${item.product}</td>
          <td class="right">${item.quantity}</td>
          <td class="right">${formatCurrency(item.unitPrice)}</td>
          <td class="right">${formatCurrency(lineTotal)}</td>
        </tr>
      `;
    })
    .join('');

  orderTotalLabel.textContent = `Order total: ${formatCurrency(total)}`;
}

function resetDashboard() {
  state.searchTerm = '';
  state.selectedCustomerId = null;
  state.selectedOrderId = null;

  customerSearch.value = '';
  selectedCustomerLabel.textContent = 'Selected: none';
  selectedOrderLabel.textContent = 'Selected: none';
  statusMessage.textContent = 'Status: Ready';
  orderTotalLabel.textContent = 'Order total: £0.00';
  ordersTbody.innerHTML = '<tr><td colspan="3">Select a customer to view their orders.</td></tr>';
  orderDetailsTbody.innerHTML = '<tr><td colspan="4">Select an order to see line items.</td></tr>';
  renderCustomers();
}

customerSearch.addEventListener('input', (event) => {
  state.searchTerm = event.target.value;

  if (state.selectedCustomerId) {
    const matchedCustomer = getFilteredCustomers().some((customer) => customer.customerId === state.selectedCustomerId);
    if (!matchedCustomer) {
      state.selectedCustomerId = null;
      selectedCustomerLabel.textContent = 'Selected: none';
      clearOrderDetails();
      ordersTbody.innerHTML = '<tr><td colspan="3">Select a customer to view their orders.</td></tr>';
    }
  }

  renderCustomers();
  statusMessage.textContent = `Status: Showing ${getFilteredCustomers().length} matching customer${getFilteredCustomers().length === 1 ? '' : 's'}`;
});

customersTbody.addEventListener('click', (event) => {
  const row = event.target.closest('.row.is-clickable');
  if (!row) return;

  const customerId = row.dataset.customerId;
  const customer = customers.find((item) => item.customerId === customerId);

  if (!customer) return;

  state.selectedCustomerId = customerId;
  state.selectedOrderId = null;
  selectedCustomerLabel.textContent = `Selected: ${customer.companyName} (${customer.customerId})`;
  selectedOrderLabel.textContent = 'Selected: none';
  renderCustomers();
  renderOrdersForCustomer(customerId);

  const orderCount = orders.filter((order) => order.customerId === customerId).length;
  statusMessage.textContent = orderCount
    ? `Status: ${orderCount} order${orderCount === 1 ? '' : 's'} loaded for ${customer.companyName}`
    : `Status: No orders found for ${customer.companyName}`;

  clearOrderDetails();
  renderOrdersForCustomer(customerId);
});

ordersTbody.addEventListener('click', (event) => {
  const row = event.target.closest('.row.is-clickable');
  if (!row) return;

  const orderId = row.dataset.orderId;
  const order = orders.find((item) => String(item.orderId) === String(orderId));

  if (!order) return;

  state.selectedOrderId = orderId;
  selectedOrderLabel.textContent = `Selected: ${order.orderId}`;
  renderOrderDetails(orderId);
  statusMessage.textContent = `Status: Order ${order.orderId} selected`;
});

resetButton.addEventListener('click', resetDashboard);

resetDashboard();
