
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  UserRound,
  Phone,
  MapPin,
  ShoppingBag,
  Wallet,
  CalendarDays,
  X,
  RefreshCw,
  ChevronRight,
  Package,
  CheckCircle2,
  Truck,
  XCircle,
  Shirt,
  
  Layers,

} from "lucide-react";

import { supabase } from "../supabase";
import "./Customers.css";

type OrderItem = {
  product_id?: number;
  product_name?: string;
  name?: string;
  team?: string;
  image?: string | null;
  size?: string;
  quantity?: number;
  unit_price?: number;
  line_total?: number;
  name_number?: boolean;
  name_number_price?: number;
  player_name?: string | null;
  player_number?: string | null;
  patch?: boolean;
  patch_price?: number;
};

type ShopOrder = {
  id: number;
  order_number: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_city: string | null;
  customer_address: string | null;
  items: OrderItem[] | null;
  subtotal: number | null;
  total: number | null;
  payment_status: string | null;
  delivery_status: string | null;
  created_at: string;
};

type Customer = {
  key: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  orders: ShopOrder[];
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
};

const money = (value: number) =>
  `${Number(value || 0).toLocaleString("fr-FR")} DH`;

const formatDate = (value: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// توحيد أرقام الهاتف المغربية
const normalizePhone = (phone: string) => {
  let value = phone.replace(/\D/g, "");

  if (!value) return "";

  if (value.startsWith("00")) {
    value = value.slice(2);
  }

  if (value.startsWith("212")) {
    value = `0${value.slice(3)}`;
  }

  return value;
};

const getStatusLabel = (status: string | null) => {
  const statuses: Record<string, string> = {
    new: "New",
    processing: "Processing",
    confirmed: "Confirmed",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    pending: "Pending",
    paid: "Paid",
    failed: "Failed",
    refunded: "Refunded",
  };

  return statuses[(status || "").toLowerCase()] || status || "Unknown";
};

const getStatusClass = (status: string | null) => {
  const value = (status || "").toLowerCase();

  if (["delivered", "paid", "confirmed"].includes(value)) {
    return "success";
  }

  if (["cancelled", "failed", "refunded"].includes(value)) {
    return "danger";
  }

  if (["processing", "shipped"].includes(value)) {
    return "info";
  }

  return "warning";
};

const getItems = (items: OrderItem[] | null) =>
  Array.isArray(items) ? items : [];

const isCancelled = (order: ShopOrder) =>
  (order.delivery_status || "").toLowerCase() === "cancelled";

const getOrderValue = (order: ShopOrder) => {
  if (isCancelled(order)) return 0;
  return Number(order.total || 0);
};

export default function Customers() {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);
  const [error, setError] = useState("");

  const loadCustomers = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("shop_orders")
        .select(
          "id, order_number, customer_name, customer_phone, customer_city, customer_address, items, subtotal, total, payment_status, delivery_status, created_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setOrders((data || []) as ShopOrder[]);
    } catch (fetchError) {
      console.error("Customers loading error:", fetchError);

      setError(
        "Unable to load customers. Make sure your admin account has permission to view orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const customers = useMemo<Customer[]>(() => {
    const grouped = new Map<string, ShopOrder[]>();

    orders.forEach((order) => {
      const originalPhone = (order.customer_phone || "").trim();
      const normalizedPhone = normalizePhone(originalPhone);

      // إلا ما كانش رقم الهاتف، نخلي الطلب بوحدو
      const key = normalizedPhone || `order-${order.id}`;

      const existing = grouped.get(key) || [];
      existing.push(order);
      grouped.set(key, existing);
    });

    return Array.from(grouped.entries())
      .map(([key, customerOrders]) => {
        const sortedOrders = [...customerOrders].sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        );

        const latest = sortedOrders[0];

        const validOrders = sortedOrders.filter(
          (order) => !isCancelled(order)
        );

        return {
          key,
          name: latest.customer_name || "Unknown customer",
          phone: latest.customer_phone || "—",
          city: latest.customer_city || "—",
          address: latest.customer_address || "—",
          orders: sortedOrders,
          orderCount: sortedOrders.length,
          totalSpent: validOrders.reduce(
            (sum, order) => sum + Number(order.total || 0),
            0
          ),
          lastOrder: latest.created_at,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.lastOrder).getTime() -
          new Date(a.lastOrder).getTime()
      );
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return customers;

    return customers.filter((customer) => {
      return (
        customer.name.toLowerCase().includes(term) ||
        customer.phone.toLowerCase().includes(term) ||
        customer.city.toLowerCase().includes(term) ||
        customer.address.toLowerCase().includes(term)
      );
    });
  }, [customers, search]);

  const totalRevenue = orders.reduce(
    (sum, order) => sum + getOrderValue(order),
    0
  );

  const repeatCustomers = customers.filter(
    (customer) => customer.orders.filter((order) => !isCancelled(order)).length > 1
  ).length;

  const validOrdersCount = orders.filter(
    (order) => !isCancelled(order)
  ).length;

  const averageOrders = customers.length
    ? validOrdersCount / customers.length
    : 0;

  const handleRefresh = () => {
    void loadCustomers(true);
  };

  const openCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
  };

  const closeCustomer = () => {
    setSelectedCustomer(null);
  };

  return (
    <div className="customers-page">
      <div className="customers-header">
        <div>
          <span className="customers-eyebrow">
            CUSTOMER RELATIONSHIPS
          </span>

          <h1>Customers</h1>

          <p>
            Manage your customers and understand their shopping activity.
          </p>
        </div>

        <button
          className="customers-refresh"
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "customers-spinning" : ""}
          />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="customers-stats">
        <div className="customers-stat-card">
          <div className="customers-stat-icon purple">
            <Users size={20} />
          </div>

          <div>
            <span>Total customers</span>
            <strong>{customers.length}</strong>
            <small>Unique phone numbers</small>
          </div>
        </div>

        <div className="customers-stat-card">
          <div className="customers-stat-icon blue">
            <ShoppingBag size={20} />
          </div>

          <div>
            <span>Total orders</span>
            <strong>{orders.length}</strong>
            <small>Including cancelled orders</small>
          </div>
        </div>

        <div className="customers-stat-card">
          <div className="customers-stat-icon green">
            <Wallet size={20} />
          </div>

          <div>
            <span>Total order value</span>
            <strong>{money(totalRevenue)}</strong>
            <small>Excluding cancelled orders</small>
          </div>
        </div>

        <div className="customers-stat-card">
          <div className="customers-stat-icon orange">
            <UserRound size={20} />
          </div>

          <div>
            <span>Returning customers</span>
            <strong>{repeatCustomers}</strong>
            <small>
              {averageOrders.toFixed(1)} valid orders per customer
            </small>
          </div>
        </div>
      </div>

      {/* SEARCH */}

      <div className="customers-toolbar">
        <div className="customers-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Search by name, phone, city or address..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <span className="customers-results">
          {filteredCustomers.length} customers
        </span>
      </div>

      {/* ERROR */}

      {error && (
        <div className="customers-error">
          <XCircle size={18} />

          <span>{error}</span>

          <button type="button" onClick={handleRefresh}>
            Try again
          </button>
        </div>
      )}

      {/* CUSTOMERS TABLE */}

      <div className="customers-table-wrap">
        {loading ? (
          <div className="customers-state">
            <RefreshCw
              className="customers-spinning"
              size={25}
            />
            <span>Loading customers...</span>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="customers-state">
            <div className="customers-empty-icon">
              <Users size={27} />
            </div>

            <strong>
              {search ? "No customers found" : "No customers yet"}
            </strong>

            <span>
              {search
                ? "Try another search term."
                : "Customers will appear here when orders are placed."}
            </span>
          </div>
        ) : (
          <table className="customers-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Location</th>
                <th>Orders</th>
                <th>Total spent</th>
                <th>Last order</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.key}>
                  <td>
                    <div className="customers-person">
                      <div className="customers-avatar">
                        {customer.name.charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <strong>{customer.name}</strong>
                        <small>Customer</small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="customers-contact">
                      <Phone size={14} />
                      {customer.phone}
                    </div>
                  </td>

                  <td>
                    <div className="customers-contact">
                      <MapPin size={14} />
                      {customer.city}
                    </div>
                  </td>

                  <td>
                    <span className="customers-order-count">
                      {customer.orderCount}
                    </span>
                  </td>

                  <td>
                    <strong className="customers-money">
                      {money(customer.totalSpent)}
                    </strong>
                  </td>

                  <td>
                    <span className="customers-date">
                      {formatDate(customer.lastOrder)}
                    </span>
                  </td>

                  <td>
                    <button
                      className="customers-view-button"
                      type="button"
                      onClick={() => openCustomer(customer)}
                    >
                      View <ChevronRight size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* CUSTOMER DETAILS MODAL */}

      {selectedCustomer && (
        <div
          className="customers-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeCustomer();
            }
          }}
        >
          <section
            className="customers-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customers-modal-title"
          >
            <div className="customers-modal-header">
              <div>
                <span className="customers-eyebrow">
                  CUSTOMER PROFILE
                </span>

                <h2 id="customers-modal-title">
                  {selectedCustomer.name}
                </h2>
              </div>

              <button
                type="button"
                className="customers-close"
                onClick={closeCustomer}
                aria-label="Close customer details"
              >
                <X size={20} />
              </button>
            </div>

            {/* PROFILE */}

            <div className="customers-profile">
              <div className="customers-profile-avatar">
                {selectedCustomer.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{selectedCustomer.name}</strong>

                <span>
                  {selectedCustomer.orders.filter(
                    (order) => !isCancelled(order)
                  ).length > 1
                    ? "Returning customer"
                    : "New customer"}
                </span>
              </div>
            </div>

            {/* CUSTOMER INFORMATION */}

            <div className="customers-detail-grid">
              <div className="customers-detail-card">
                <Phone size={17} />
                <span>Phone number</span>
                <strong>{selectedCustomer.phone}</strong>
              </div>

              <div className="customers-detail-card">
                <MapPin size={17} />
                <span>City</span>
                <strong>{selectedCustomer.city}</strong>
              </div>

              <div className="customers-detail-card">
                <ShoppingBag size={17} />
                <span>Total orders</span>
                <strong>{selectedCustomer.orderCount}</strong>
              </div>

              <div className="customers-detail-card">
                <Wallet size={17} />
                <span>Total spent</span>
                <strong>{money(selectedCustomer.totalSpent)}</strong>
              </div>
            </div>

            {/* ADDRESS */}

            <div className="customers-address">
              <MapPin size={17} />

              <div>
                <span>Delivery address</span>
                <strong>{selectedCustomer.address}</strong>
              </div>
            </div>

            {/* ORDER HISTORY */}

            <div className="customers-history-heading">
              <div>
                <h3>Order history</h3>

                <span>
                  {selectedCustomer.orderCount} recorded orders
                </span>
              </div>
            </div>

            <div className="customers-history">
              {selectedCustomer.orders.map((order) => (
                <article
                  className="customers-history-order"
                  key={order.id}
                >
                  <div className="customers-history-top">
                    <div>
                      <strong>
                        {order.order_number || `Order #${order.id}`}
                      </strong>

                      <span>
                        <CalendarDays size={13} />
                        {formatDateTime(order.created_at)}
                      </span>
                    </div>

                    <strong className="customers-money">
                      {money(Number(order.total || 0))}
                    </strong>
                  </div>

                  {/* ORDER STATUSES */}

                  <div className="customers-history-statuses">
                    <span
                      className={`customers-status ${getStatusClass(
                        order.delivery_status
                      )}`}
                    >
                      <Truck size={13} />
                      {getStatusLabel(order.delivery_status)}
                    </span>

                    <span
                      className={`customers-status ${getStatusClass(
                        order.payment_status
                      )}`}
                    >
                      <CheckCircle2 size={13} />
                      {getStatusLabel(order.payment_status)}
                    </span>
                  </div>

                  {isCancelled(order) && (
                    <div className="customers-error">
                      <XCircle size={15} />
                      This order was cancelled.
                    </div>
                  )}

                  {/* ORDER PRODUCTS */}

                  <div className="customers-history-items">
                    {getItems(order.items).length === 0 ? (
                      <div className="customers-state">
                        <Package size={19} />
                        <span>No product details available.</span>
                      </div>
                    ) : (
                      getItems(order.items).map((item, index) => {
                        const quantity = Number(item.quantity || 1);
                        const unitPrice = Number(item.unit_price || 0);

                        const lineTotal =
                          item.line_total !== undefined &&
                          item.line_total !== null
                            ? Number(item.line_total)
                            : unitPrice * quantity;

                        return (
                          <div
                            className="customers-history-item"
                            key={`${order.id}-${item.product_id || index}`}
                          >
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.product_name || item.name || "Product"}
                              />
                            ) : (
                              <div className="customers-item-placeholder">
                                <Package size={17} />
                              </div>
                            )}

                            <div className="customers-item-info">
                              <strong>
                                {item.product_name || item.name || "Product"}
                              </strong>

                              <span>
                                {item.team || "—"}
                                {item.size ? ` · Size ${item.size}` : ""}
                                {` · Qty ${quantity}`}
                              </span>

                              {item.name_number && (
                                <span>
                                  <Shirt size={13} />
                                  Name & Number:{" "}
                                  {item.player_name || "No name"}
                                  {item.player_number
                                    ? ` #${item.player_number}`
                                    : ""}
                                  {" · "}
                                  +{money(
                                    Number(item.name_number_price || 0)
                                  )}
                                </span>
                              )}

                              {item.patch && (
                                <span>
                                  <Layers size={13} />
                                  Patch option · +{money(
                                    Number(item.patch_price || 0)
                                  )}
                                </span>
                              )}

                              <span>
                                <Wallet size={13} />
                                Unit price: {money(unitPrice)}
                              </span>
                            </div>

                            <strong className="customers-item-total">
                              {money(lineTotal)}
                            </strong>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* ORDER TOTAL */}

                  <div className="customers-order-footer">
                    <span>Order total</span>
                    <strong>{money(Number(order.total || 0))}</strong>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
