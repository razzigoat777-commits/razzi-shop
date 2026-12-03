
import type { ProductTableProps } from "../../adminTypes";
import "./ProductTable.css";

export default function ProductTable({
  products,
  loading,
  onEdit,
  onDelete,
}: ProductTableProps) {
  if (loading) {
    return <div className="rd-empty">Loading products...</div>;
  }

  if (products.length === 0) {
    return <div className="rd-empty">No products found.</div>;
  }

  return (
    <div className="rd-products-table-card">
      <div className="rd-products-table-scroll">
        <table className="rd-products-table">
          <thead>
            <tr>
              <th>PRODUCT</th>
              <th>TEAM</th>
              <th>CATEGORY</th>
              <th>PRICE</th>
              <th>IMAGES</th>
              <th>SIZES</th>
              <th>STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="rd-products-product">
                    <div className="rd-products-image">
                      {product.image ? (
                        <img src={product.image} alt={product.name} />
                      ) : (
                        <span>No image</span>
                      )}
                    </div>

                    <strong>{product.name}</strong>
                  </div>
                </td>

                <td>{product.team || "—"}</td>
                <td>{product.category || "—"}</td>

                <td className="rd-products-price">
                  {Number(product.price).toLocaleString("fr-FR")} DH
                </td>

                <td>
                  {product.images?.length || (product.image ? 1 : 0)}
                </td>

                <td>
                  <div className="rd-products-sizes">
                    {product.sizes?.length
                      ? product.sizes.join(", ")
                      : "—"}
                  </div>
                </td>

                <td>
                  <span
                    className={`rd-products-status rd-products-status-${product.status}`}
                  >
                    {product.status || "Unknown"}
                  </span>
                </td>

                <td>
                  <div className="rd-products-actions">
                    <button
                      type="button"
                      className="rd-products-edit"
                      onClick={() => onEdit(product)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="rd-products-delete"
                      onClick={() => onDelete(product.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
