
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  RefreshCw,
  FolderOpen,
  Eye,
  EyeOff,
  GripVertical,
  Tag,
} from "lucide-react";
import { supabase } from "../supabase";
import "./ShopCategories.css";

type ShopCategory = {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
};

const emptyForm = {
  name: "",
  sort_order: "0",
};

function createSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function ShopCategories() {
  const [categories, setCategories] = useState<ShopCategory[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: loadError } = await supabase
      .from("shop_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (loadError) {
      setError(loadError.message);
      setCategories([]);
    } else {
      setCategories((data ?? []) as ShopCategory[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  function openAddForm() {
    setEditingId(null);
    setForm({
      name: "",
      sort_order: String(categories.length + 1),
    });
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEditForm(category: ShopCategory) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      sort_order: String(category.sort_order),
    });
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = form.name.trim();
    const slug = createSlug(name);
    const sortOrder = Number(form.sort_order);

    if (!name) {
      setError("Please enter a category name.");
      return;
    }

    if (!slug) {
      setError("This category name cannot create a valid URL slug.");
      return;
    }

    if (!Number.isFinite(sortOrder) || sortOrder < 0) {
      setError("Display order must be 0 or more.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const duplicate = categories.find(
        (category) =>
          category.id !== editingId &&
          (category.name.toLowerCase() === name.toLowerCase() ||
            category.slug === slug)
      );

      if (duplicate) {
        setError("A category with this name already exists.");
        setSaving(false);
        return;
      }

      if (editingId !== null) {
        const oldCategory = categories.find(
          (category) => category.id === editingId
        );

        if (!oldCategory) {
          throw new Error("Category not found. Refresh and try again.");
        }

        if (oldCategory.name !== name) {
          const { error: productsError } = await supabase
            .from("products")
            .update({ category: name })
            .eq("category", oldCategory.name);

          if (productsError) throw productsError;
        }

        const { error: updateError } = await supabase
          .from("shop_categories")
          .update({
            name,
            slug,
            sort_order: sortOrder,
          })
          .eq("id", editingId);

        if (updateError) throw updateError;

        setNotice("Category updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("shop_categories")
          .insert({
            name,
            slug,
            sort_order: sortOrder,
            is_active: true,
          });

        if (insertError) throw insertError;

        setNotice("Category created successfully.");
      }

      closeForm();
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category: ShopCategory) {
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("shop_categories")
      .update({ is_active: !category.is_active })
      .eq("id", category.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setNotice(
      category.is_active
        ? "Category hidden from the store."
        : "Category is now visible in the store."
    );

    await loadCategories();
  }

  async function deleteCategory(category: ShopCategory) {
    setError("");
    setNotice("");

    const { count, error: countError } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category", category.name);

    if (countError) {
      setError(countError.message);
      return;
    }

    if ((count ?? 0) > 0) {
      setError(
        `Cannot delete "${category.name}" because ${count} product(s) use it. Move those products to another category first.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete "${category.name}" permanently? This action cannot be undone.`
    );

    if (!confirmed) return;

    const { error: deleteError } = await supabase
      .from("shop_categories")
      .delete()
      .eq("id", category.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setNotice("Category deleted successfully.");
    await loadCategories();
  }

  const activeCount = categories.filter(
    (category) => category.is_active
  ).length;

  return (
    <section className="shop-categories">
      <div className="shop-categories-heading">
        <div>
          <span className="shop-categories-eyebrow">
            STORE MANAGEMENT / CATALOG
          </span>
          <h2>Shop Categories</h2>
          <p>
            Create and organize the categories customers use to browse
            your products.
          </p>
        </div>

        <button
          type="button"
          className="shop-category-primary-button"
          onClick={openAddForm}
        >
          <Plus size={18} />
          ADD CATEGORY
        </button>
      </div>

      <div className="shop-category-stats">
        <div className="shop-category-stat">
          <span className="shop-category-stat-icon">
            <FolderOpen size={20} />
          </span>
          <div>
            <strong>{categories.length}</strong>
            <span>Total categories</span>
          </div>
        </div>

        <div className="shop-category-stat">
          <span className="shop-category-stat-icon active">
            <Eye size={20} />
          </span>
          <div>
            <strong>{activeCount}</strong>
            <span>Visible in store</span>
          </div>
        </div>

        <div className="shop-category-stat">
          <span className="shop-category-stat-icon hidden">
            <EyeOff size={20} />
          </span>
          <div>
            <strong>{categories.length - activeCount}</strong>
            <span>Hidden categories</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="shop-category-message error">
          {error}
        </div>
      )}

      {notice && (
        <div className="shop-category-message success">
          {notice}
        </div>
      )}

      {showForm && (
        <form
          className="shop-category-form"
          onSubmit={(event) => void saveCategory(event)}
        >
          <div className="shop-category-form-heading">
            <div>
              <span>{editingId ? "EDIT CATEGORY" : "NEW CATEGORY"}</span>
              <h3>
                {editingId ? "Update category" : "Create a category"}
              </h3>
            </div>

            <button
              type="button"
              className="shop-category-icon-button"
              onClick={closeForm}
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <div className="shop-category-form-grid">
            <label>
              Category name
              <input
                autoFocus
                required
                maxLength={60}
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Example: FOOTBALL JERSEYS"
              />
            </label>

            <label>
              Display order
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.sort_order}
                onChange={(event) =>
                  setForm({ ...form, sort_order: event.target.value })
                }
              />
            </label>
          </div>

          <div className="shop-category-slug-preview">
            <span>URL SLUG PREVIEW</span>
            <strong>{createSlug(form.name) || "your-category-name"}</strong>
          </div>

          <div className="shop-category-form-actions">
            <button
              type="button"
              className="shop-category-secondary-button"
              onClick={closeForm}
              disabled={saving}
            >
              CANCEL
            </button>

            <button
              type="submit"
              className="shop-category-primary-button"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? "SAVING..." : "SAVE CATEGORY"}
            </button>
          </div>
        </form>
      )}

      <div className="shop-category-list-heading">
        <div>
          <h3>All categories</h3>
          <p>Manage the categories available in your online store.</p>
        </div>

        <button
          type="button"
          className="shop-category-refresh"
          onClick={() => void loadCategories()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          REFRESH
        </button>
      </div>

      {loading ? (
        <div className="shop-category-empty">
          <RefreshCw size={25} className="shop-category-spinner" />
          <strong>Loading categories...</strong>
        </div>
      ) : categories.length === 0 ? (
        <div className="shop-category-empty">
          <Tag size={32} />
          <strong>No categories found</strong>
          <span>Create your first shop category to get started.</span>
          <button
            type="button"
            className="shop-category-primary-button"
            onClick={openAddForm}
          >
            <Plus size={17} />
            CREATE FIRST CATEGORY
          </button>
        </div>
      ) : (
        <div className="shop-category-table-wrap">
          <table className="shop-category-table">
            <thead>
              <tr>
                <th>CATEGORY</th>
                <th>URL SLUG</th>
                <th>ORDER</th>
                <th>VISIBILITY</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td>
                    <div className="shop-category-name-cell">
                      <span className="shop-category-drag-icon">
                        <GripVertical size={17} />
                      </span>
                      <span className="shop-category-row-icon">
                        <Tag size={18} />
                      </span>
                      <strong>{category.name}</strong>
                    </div>
                  </td>

                  <td>
                    <code>{category.slug}</code>
                  </td>

                  <td>
                    <span className="shop-category-order">
                      {category.sort_order}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`shop-category-status ${
                        category.is_active ? "visible" : "hidden"
                      }`}
                    >
                      <span />
                      {category.is_active ? "VISIBLE" : "HIDDEN"}
                    </span>
                  </td>

                  <td>
                    <div className="shop-category-actions">
                      <button
                        type="button"
                        onClick={() => void toggleCategory(category)}
                        aria-label={
                          category.is_active ? "Hide category" : "Show category"
                        }
                        title={
                          category.is_active ? "Hide category" : "Show category"
                        }
                      >
                        {category.is_active ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditForm(category)}
                        aria-label="Edit category"
                        title="Edit category"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        className="delete"
                        onClick={() => void deleteCategory(category)}
                        aria-label="Delete category"
                        title="Delete category"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="shop-category-note">
        <strong>Important:</strong> Hiding a category removes it from the
        customer-facing category list, but keeps its products and data.
        Categories that are still assigned to products cannot be deleted.
      </div>
    </section>
  );
}
