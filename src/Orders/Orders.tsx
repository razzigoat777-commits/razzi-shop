
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Eye,
  X,
  Package,
  UserRound,
  Phone,
  MapPin,
  CreditCard,
  Truck,
  CalendarDays,
  ShoppingBag,
  CheckCircle2,
  Clock3,
  AlertCircle,
} from "lucide-react";
import { supabase } from "../supabase";
import "./Orders.css";

type OrderItem = {
  product_id?: number;
  product_name?: string;
  team?: string;
  image?: string | null;
  size?: string;
  quantity?: number;
  unit_price?: number;
  name_number?: boolean;
  player_name?: string | null;
  player_number?: string | null;
  name_number_price?: number;
  patch?: boolean;
  patch_price?: number;
  line_total?: number;
};

type OrderRecord = {
  id: number;
  order_number: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_city: string | null;
  customer_address: string | null;
  items: OrderItem[] | null;
  subtotal: number | null;
  total: number | null;
  payment_method: string | null;
  payment_status: string | null;
  delivery_status: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
};

const deliveryStatuses = [
  { value: "new", label: "New" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "returned", label: "Returned" },
];

const paymentStatuses = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "refunded", label: "Refunded" },
];

const money = (value: number | string | null | undefined) =>
  `${Number(value || 0).toLocaleString("fr-FR")} DH`;

const formatDate = (value: string | null | undefined) => {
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

const getItems = (items: OrderItem[] | null | undefined): OrderItem[] =>
  Array.isArray(items) ? items : [];

const deliveryLabel = (value: string | null) => {
  if (!value) return "Unknown";

  return (
    deliveryStatuses.find((status) => status.value === value)?.label ||
    value
  );
};

const paymentLabel = (value: string | null) => {
  if (!value) return "Unknown";

  return (
    paymentStatuses.find((status) => status.value === value)?.label ||
    value
  );
};

const paymentMethodLabel = (value: string | null) => {
  if (value === "cash_on_delivery") return "Cash on delivery";
  if (value === "card") return "Card payment";
  return value || "Not specified";
};

const isExcludedFromRevenue = (order: OrderRecord) => {
  const status = (order.delivery_status || "").toLowerCase();

  return status === "cancelled" || status === "returned";
};

const isStockSensitiveStatus = (status: string) =>
  status === "cancelled" || status === "returned";

function Orders() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [deliveryFilter, setDeliveryFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] =
    useState<OrderRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  const loadOrders = useCallback(
    async (isRefresh = false, silent = false) => {
      if (!silent) {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
      }

      try {
        const { data, error: fetchError } = await supabase
          .from("shop_orders")
          .select("*")
          .order("created_at", { ascending: false });

        if (fetchError) throw fetchError;

        const freshOrders = (data || []) as OrderRecord[];

        setOrders(freshOrders);

        setSelectedOrder((current) => {
          if (!current) return null;
          return freshOrders.find((order) => order.id === current.id) || null;
        });

        if (!silent) setError("");
      } catch (fetchError) {
        console.error("Orders loading error:", fetchError);

        if (!silent) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Unable to load orders. Check your Supabase connection and admin permissions."
          );
        }
      } finally {
        if (!silent) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void loadOrders();

    const channel = supabase
      .channel("admin-shop-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shop_orders",
        },
        () => {
          void loadOrders(false, true);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !term ||
        (order.order_number || "").toLowerCase().includes(term) ||
        (order.customer_name || "").toLowerCase().includes(term) ||
        (order.customer_phone || "").toLowerCase().includes(term) ||
        (order.customer_city || "").toLowerCase().includes(term);

      const matchesDelivery =
        deliveryFilter === "all" ||
        order.delivery_status === deliveryFilter;

      const matchesPayment =
        paymentFilter === "all" ||
        order.payment_status === paymentFilter;

      return matchesSearch && matchesDelivery && matchesPayment;
    });
  }, [orders, search, deliveryFilter, paymentFilter]);

  const stats = useMemo(() => {
    const revenue = orders
      .filter(
        (order) =>
          order.payment_status === "paid" &&
          !isExcludedFromRevenue(order)
      )
      .reduce((sum, order) => sum + Number(order.total || 0), 0);

    return {
      total: orders.length,
      new: orders.filter((order) => order.delivery_status === "new").length,
      processing: orders.filter(
        (order) =>
          order.delivery_status === "processing" ||
          order.delivery_status === "confirmed"
      ).length,
      delivered: orders.filter(
        (order) => order.delivery_status === "delivered"
      ).length,
      revenue,
    };
  }, [orders]);

  const updateOrder = async (
    orderId: number,
    field: "delivery_status" | "payment_status",
    value: string
  ) => {
    if (saving) return;

    const currentOrder = orders.find((order) => order.id === orderId);

    if (!currentOrder) return;

    if (field === "delivery_status") {
      const oldStatus = currentOrder.delivery_status || "new";

      if (
        isStockSensitiveStatus(value) ||
        isStockSensitiveStatus(oldStatus)
      ) {
        setError(
          "Cancel and Return are temporarily disabled until automatic stock restoration is safely configured."
        );
        return;
      }
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: updateError } = await supabase
        .from("shop_orders")
        .update({
          [field]: value,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
        .select()
        .single();

      if (updateError) throw updateError;

      const updated = data as OrderRecord;

      setOrders((current) =>
        current.map((order) => (order.id === orderId ? updated : order))
      );

      setSelectedOrder((current) =>
        current?.id === orderId ? updated : current
      );

      setSuccess("Order updated successfully.");
    } catch (updateError) {
      console.error("Order update error:", updateError);

      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update this order. Check your admin permissions."
      );
    } finally {
      setSaving(false);
    }
  };

  const openOrder = (order: OrderRecord) => {
    setSelectedOrder(order);
    setSuccess("");
    setError("");
  };

  return (
    <div className="orders-page">
      <div className="orders-heading">
        <div>
          <span className="orders-eyebrow">SALES MANAGEMENT</span>
          <h1>Orders</h1>
          <p>Manage customer orders, payments and deliveries.</p>
        </div>

        <button
          className="orders-refresh"
          type="button"
          onClick={() => void loadOrders(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "orders-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="orders-alert orders-alert-error">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="orders-alert orders-alert-success">
          <CheckCircle2 size={17} />
          <span>{success}</span>
        </div>
      )}

      <div className="orders-stats">
        <div className="orders-stat-card">
          <span className="orders-stat-icon">
            <ShoppingBag size={19} />
          </span>
          <span className="orders-stat-label">Total orders</span>
          <strong>{stats.total}</strong>
          <small>All received orders</small>
        </div>

        <div className="orders-stat-card">
          <span className="orders-stat-icon">
            <Clock3 size={19} />
          </span>
          <span className="orders-stat-label">New orders</span>
          <strong>{stats.new}</strong>
          <small>Waiting for confirmation</small>
        </div>

        <div className="orders-stat-card">
          <span className="orders-stat-icon">
            <Package size={19} />
          </span>
          <span className="orders-stat-label">In progress</span>
          <strong>{stats.processing}</strong>
          <small>Confirmed or processing</small>
        </div>

        <div className="orders-stat-card">
          <span className="orders-stat-icon">
            <Truck size={19} />
          </span>
          <span className="orders-stat-label">Delivered</span>
          <strong>{stats.delivered}</strong>
          <small>Successfully delivered</small>
        </div>

        <div className="orders-stat-card orders-stat-revenue">
          <span className="orders-stat-icon">
            <CreditCard size={19} />
          </span>
          <span className="orders-stat-label">Paid revenue</span>
          <strong>{money(stats.revenue)}</strong>
          <small>Paid orders only, excluding cancelled and returned</small>
        </div>
      </div>

      <div className="orders-toolbar">
        <div className="orders-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order, customer, phone or city..."
          />
        </div>

        <select
          value={deliveryFilter}
          onChange={(event) => setDeliveryFilter(event.target.value)}
          aria-label="Filter by delivery status"
        >
          <option value="all">All delivery statuses</option>
          {deliveryStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(event) => setPaymentFilter(event.target.value)}
          aria-label="Filter by payment status"
        >
          <option value="all">All payment statuses</option>
          {paymentStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </div>

      <div className="orders-table-card">
        <div className="orders-table-heading">
          <div>
            <h2>All orders</h2>
            <p>{filteredOrders.length} orders displayed</p>
          </div>
        </div>

        {loading ? (
          <div className="orders-state">
            <RefreshCw className="orders-spin" size={25} />
            <span>Loading orders...</span>
          </div>
        ) : error && orders.length === 0 ? (
          <div className="orders-state">
            <AlertCircle size={28} />
            <strong>Could not load orders</strong>
            <span>Check your Supabase table and admin permissions.</span>
            <button type="button" onClick={() => void loadOrders()}>
              Try again
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="orders-state">
            <ShoppingBag size={30} />
            <strong>No orders found</strong>
            <span>
              {orders.length === 0
                ? "New customer orders will appear here."
                : "Try changing your search or filters."}
            </span>
          </div>
        ) : (
          <div className="orders-table-scroll">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Delivery</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong className="orders-number">
                        {order.order_number || `#${order.id}`}
                      </strong>
                      <small>{getItems(order.items).length} item(s)</small>
                    </td>

                    <td>
                      <strong>{order.customer_name || "Unknown customer"}</strong>
                      <small>{order.customer_phone || "—"}</small>
                    </td>

                    <td>
                      <span className="orders-date">
                        {formatDate(order.created_at)}
                      </span>
                    </td>

                    <td>
                      <strong>{money(order.total)}</strong>
                    </td>

                    <td>
                      <span
                        className={`orders-status payment-${order.payment_status || "pending"}`}
                      >
                        {paymentLabel(order.payment_status)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`orders-status delivery-${order.delivery_status || "new"}`}
                      >
                        {deliveryLabel(order.delivery_status)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="orders-view-button"
                        onClick={() => openOrder(order)}
                        aria-label={`View ${order.order_number || order.id}`}
                      >
                        <Eye size={17} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrder && (
        <div
          className="orders-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setSelectedOrder(null);
            }
          }}
        >
          <div
            className="orders-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="orders-modal-title"
          >
            <div className="orders-modal-header">
              <div>
                <span className="orders-eyebrow">ORDER DETAILS</span>
                <h2 id="orders-modal-title">
                  {selectedOrder.order_number || `#${selectedOrder.id}`}
                </h2>
                <p>
                  <CalendarDays size={14} />
                  {formatDate(selectedOrder.created_at)}
                </p>
              </div>

              <button
                type="button"
                className="orders-close"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <div className="orders-modal-content">
              <section className="orders-detail-section">
                <h3>
                  <UserRound size={17} /> Customer information
                </h3>

                <div className="orders-customer-grid">
                  <div>
                    <span>Full name</span>
                    <strong>{selectedOrder.customer_name || "—"}</strong>
                  </div>

                  <div>
                    <span>Phone</span>
                    <strong>
                      <Phone size={14} />
                      {selectedOrder.customer_phone || "—"}
                    </strong>
                  </div>

                  <div>
                    <span>City</span>
                    <strong>{selectedOrder.customer_city || "—"}</strong>
                  </div>

                  <div>
                    <span>Address</span>
                    <strong>
                      <MapPin size={14} />
                      {selectedOrder.customer_address || "—"}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="orders-detail-section">
                <h3>
                  <ShoppingBag size={17} /> Ordered products
                </h3>

                <div className="orders-items-list">
                  {getItems(selectedOrder.items).length === 0 ? (
                    <div className="orders-state">
                      <Package size={22} />
                      <span>No product details available.</span>
                    </div>
                  ) : (
                    getItems(selectedOrder.items).map((item, index) => {
                      const quantity = Number(item.quantity || 1);
                      const unitPrice = Number(item.unit_price || 0);
                      const lineTotal =
                        item.line_total != null
                          ? Number(item.line_total)
                          : unitPrice * quantity;

                      return (
                        <div
                          className="orders-item"
                          key={`${item.product_id || "item"}-${index}`}
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.product_name || "Product"}
                            />
                          ) : (
                            <div className="orders-item-placeholder">
                              <Package size={20} />
                            </div>
                          )}

                          <div className="orders-item-info">
                            <strong>{item.product_name || "Product"}</strong>
                            {item.team && <span>{item.team}</span>}

                            <span>
                              Size: {item.size || "—"} · Qty: {quantity}
                            </span>

                            {item.name_number && (
                              <>
                                <span>Name: {item.player_name || "—"}</span>
                                <span>Number: {item.player_number || "—"}</span>
                                <span>
                                  Name & Number: +{money(item.name_number_price)}
                                </span>
                              </>
                            )}

                            {item.patch && (
                              <span>
                                Patch: Yes (+{money(item.patch_price)})
                              </span>
                            )}

                            <span>Unit price: {money(unitPrice)}</span>
                          </div>

                          <strong className="orders-item-price">
                            {money(lineTotal)}
                          </strong>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              <section className="orders-detail-section">
                <h3>
                  <CreditCard size={17} /> Payment summary
                </h3>

                <div className="orders-total-line">
                  <span>Subtotal</span>
                  <strong>
                    {money(selectedOrder.subtotal || selectedOrder.total)}
                  </strong>
                </div>

                <div className="orders-total-line orders-grand-total">
                  <span>Total</span>
                  <strong>{money(selectedOrder.total)}</strong>
                </div>

                <div className="orders-payment-method">
                  Payment method:{" "}
                  <strong>
                    {paymentMethodLabel(selectedOrder.payment_method)}
                  </strong>
                </div>
              </section>

              <section className="orders-detail-section">
                <h3>
                  <Truck size={17} /> Update order status
                </h3>

                <div className="orders-status-edit-grid">
                  <label>
                    Delivery status
                    <select
                      value={selectedOrder.delivery_status || "new"}
                      disabled={
                        saving ||
                        isStockSensitiveStatus(
                          selectedOrder.delivery_status || ""
                        )
                      }
                      onChange={(event) =>
                        void updateOrder(
                          selectedOrder.id,
                          "delivery_status",
                          event.target.value
                        )
                      }
                    >
                      {deliveryStatuses.map((status) => (
                        <option
                          key={status.value}
                          value={status.value}
                          disabled={isStockSensitiveStatus(status.value)}
                        >
                          {status.label}
                          {isStockSensitiveStatus(status.value)
                            ? " (temporarily unavailable)"
                            : ""}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Payment status
                    <select
                      value={selectedOrder.payment_status || "pending"}
                      disabled={saving}
                      onChange={(event) =>
                        void updateOrder(
                          selectedOrder.id,
                          "payment_status",
                          event.target.value
                        )
                      }
                    >
                      {paymentStatuses.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <p className="orders-saving">
                  Cancel and Return are temporarily unavailable until safe
                  automatic stock restoration is configured.
                </p>

                {saving && (
                  <p className="orders-saving">Saving changes...</p>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Orders;
