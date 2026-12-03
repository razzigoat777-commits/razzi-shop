import type { ProductTableProps } from "../adminTypes";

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
    <div className="rd-table-card">
      <div className="rd-table-scroll">
        <table className="rd-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Team</th>
              <th>Category</th>
              <th>Price</th>
              <th>Images</th>
              <th>Sizes</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="rd-product-cell">
                    {product.image && (
                      <img
                        src={product.image}
                        alt={product.name}
                      />
                    )}
                    <strong>{product.name}</strong>
                  </div>
                </td>

                <td>{product.team || "—"}</td>
                <td>{product.category || "—"}</td>
                <td>{Number(product.price).toLocaleString("fr-FR")} DH</td>
                <td>
                  {product.images?.length || (product.image ? 1 : 0)}
                </td>
                <td>{product.sizes?.join(", ") || "—"}</td>
                <td>
                  <span className={`rd-status rd-status-${product.status}`}>
                    {product.status}
                  </span>
                </td>
                <td>
                  <div className="rd-product-actions">
                    <button type="button" onClick={() => onEdit(product)}>
                      Edit
                    </button>
                    <button
                      type="button"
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