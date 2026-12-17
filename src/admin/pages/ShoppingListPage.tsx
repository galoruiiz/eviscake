import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Plus,
  Minus,
  Trash2,
  Loader2,
  Square,
  SquareCheck,
  Eraser,
  ShoppingCart,
  Wheat,
  Package,
  Wrench,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import {
  listShoppingItems,
  createShoppingItem,
  setShoppingItemPurchased,
  setShoppingItemPaidPrice,
  setShoppingItemUnits,
  deleteShoppingItem,
  deletePurchasedItems,
} from "../../lib/api/shopping";
import type { ShoppingItem, ShoppingItemType } from "../../lib/types";
import { useToast } from "../../context/ToastContext";
import ConfirmDialog from "../components/ConfirmDialog";

const TYPES: { value: ShoppingItemType; label: string; icon: LucideIcon }[] = [
  { value: "ingredientes", label: "Ingredientes", icon: Wheat },
  { value: "packaging", label: "Packaging", icon: Package },
  { value: "equipamiento", label: "Equipamiento", icon: Wrench },
  { value: "otros", label: "Otros", icon: Sparkles },
];

const money = (n: number) => `$${n.toLocaleString("es-AR")}`;

/** "1.500" → 1500 · "1500,50" → 1500.5 · "" → null */
function parsePrice(text: string): number | null {
  const clean = text.trim().replace(/\$/g, "").replace(/\./g, "").replace(",", ".");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const inputClass =
  "w-full px-3.5 py-2.5 bg-gray-50 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-200";

export default function ShoppingListPage() {
  const toast = useToast();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Formulario de alta
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [type, setType] = useState<ShoppingItemType>("ingredientes");
  const [adding, setAdding] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  // Precio pagado: borrador mientras se escribe, por ítem
  const [paidDrafts, setPaidDrafts] = useState<Record<string, string>>({});
  const [focusPaidId, setFocusPaidId] = useState<string | null>(null);

  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    listShoppingItems()
      .then(setItems)
      .catch(() => toast.error("No se pudo cargar la lista de compras."))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pending = items.filter((i) => !i.purchased);
  const purchased = items.filter((i) => i.purchased);

  const spent = purchased.reduce((sum, i) => sum + (i.paid_price ?? 0) * i.units, 0);

  const groups = TYPES.map((t) => ({
    ...t,
    items: pending.filter((i) => i.type === t.value),
  })).filter((g) => g.items.length > 0);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Escribí qué necesitás comprar.");
    setAdding(true);
    try {
      const item = await createShoppingItem({
        name: name.trim(),
        quantity: quantity.trim(),
        type,
      });
      setItems((prev) => [...prev, item]);
      setName("");
      setQuantity("");
      nameRef.current?.focus();
    } catch {
      toast.error("No se pudo agregar el ítem.");
    } finally {
      setAdding(false);
    }
  };

  const togglePurchased = async (item: ShoppingItem) => {
    const next = !item.purchased;
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, purchased: next } : i)));
    if (next) setFocusPaidId(item.id);
    try {
      await setShoppingItemPurchased(item.id, next);
    } catch {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, purchased: !next } : i)));
      toast.error("No se pudo actualizar el ítem.");
    }
  };

  const savePaidPrice = async (item: ShoppingItem) => {
    const draft = paidDrafts[item.id];
    if (draft === undefined) return;
    const value = parsePrice(draft);
    setPaidDrafts((d) => {
      const { [item.id]: _, ...rest } = d;
      return rest;
    });
    if (value === item.paid_price) return;
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, paid_price: value } : i)));
    try {
      await setShoppingItemPaidPrice(item.id, value);
    } catch {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, paid_price: item.paid_price } : i))
      );
      toast.error("No se pudo guardar el precio.");
    }
  };

  const changeUnits = async (item: ShoppingItem, units: number) => {
    if (units < 1) return;
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, units } : i)));
    try {
      await setShoppingItemUnits(item.id, units);
    } catch {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, units: item.units } : i)));
      toast.error("No se pudo guardar la cantidad.");
    }
  };

  const handleDelete = async (item: ShoppingItem) => {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    try {
      await deleteShoppingItem(item.id);
    } catch {
      setItems((prev) => [...prev, item]);
      toast.error("No se pudo eliminar el ítem.");
    }
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      await deletePurchasedItems();
      setItems((prev) => prev.filter((i) => !i.purchased));
      toast.success("Se limpiaron los comprados.");
      setClearOpen(false);
    } catch {
      toast.error("No se pudieron limpiar los comprados.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className={purchased.length > 0 ? "pb-24" : ""}>
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800" style={{ fontFamily: "'Playfair Display', serif" }}>
            Compras
          </h1>
          <p className="text-gray-400 text-sm mt-0.5">
            {pending.length} pendiente(s)
          </p>
        </div>
        {purchased.length > 0 && (
          <button
            onClick={() => setClearOpen(true)}
            className="flex items-center gap-2 bg-white text-gray-500 hover:text-pink-500 text-sm font-semibold px-4 py-2.5 rounded-full shadow-sm transition-colors"
          >
            <Eraser size={16} /> Limpiar comprados ({purchased.length})
          </button>
        )}
      </div>

      {/* Alta */}
      <form onSubmit={handleAdd} className="bg-white rounded-3xl shadow-sm p-4 sm:p-5 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-3">
          <input
            ref={nameRef}
            type="text"
            placeholder="¿Qué necesitás? Ej: harina 0000"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${inputClass} col-span-2 sm:col-span-5`}
          />
          <input
            type="text"
            placeholder="Cantidad"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className={`${inputClass} sm:col-span-2`}
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ShoppingItemType)}
            className={`${inputClass} sm:col-span-3`}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={adding}
            className="col-span-2 sm:col-span-2 flex items-center justify-center gap-2 bg-pink-400 hover:bg-pink-500 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-md shadow-pink-100 transition-all disabled:opacity-60"
          >
            {adding ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Agregar
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-gray-400 gap-2">
          <Loader2 size={18} className="animate-spin" /> Cargando lista…
        </div>
      ) : (
        <div className="space-y-6">
          {items.length === 0 && (
            <div className="bg-white rounded-3xl shadow-sm p-12 text-center text-gray-400">
              La lista está vacía. Agregá lo que necesites comprar.
            </div>
          )}

          {/* Pendientes, agrupados por tipo */}
          {groups.map((g) => {
            return (
              <section key={g.value} className="bg-white rounded-3xl shadow-sm">
                <div className="flex items-center justify-between px-5 pt-4 pb-2">
                  <h2 className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    <g.icon size={14} /> {g.label}
                  </h2>
                </div>
                <div className="divide-y divide-gray-50">
                  {g.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 px-5 py-3">
                      <button
                        onClick={() => togglePurchased(item)}
                        title="Marcar como comprado"
                        className="text-gray-300 hover:text-pink-400 transition-colors"
                      >
                        <Square size={22} />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-800 text-sm truncate">{item.name}</p>
                        {item.quantity && <p className="text-gray-400 text-xs">{item.quantity}</p>}
                      </div>
                      <button
                        onClick={() => handleDelete(item)}
                        title="Eliminar"
                        className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          {/* Comprados (en el carrito) */}
          {purchased.length > 0 && (
            <section className="bg-white rounded-3xl shadow-sm">
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <h2 className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  <ShoppingCart size={14} /> Comprados
                </h2>
              </div>
              <div className="divide-y divide-gray-50">
                {purchased.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3">
                    <button
                      onClick={() => togglePurchased(item)}
                      title="Volver a pendiente"
                      className="text-pink-400 hover:text-pink-500 transition-colors"
                    >
                      <SquareCheck size={22} />
                    </button>
                    <div className="flex-1 min-w-[8rem]">
                      <p className="text-sm text-gray-400 line-through truncate">{item.name}</p>
                      {item.quantity && <p className="text-gray-300 text-xs">{item.quantity}</p>}
                      {item.units > 1 && item.paid_price != null && (
                        <p className="text-pink-500 text-xs font-semibold">
                          {item.units} × {money(item.paid_price)} = {money(item.units * item.paid_price)}
                        </p>
                      )}
                    </div>
                    <label className="flex items-center gap-1 bg-gray-50 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-pink-200">
                      <span className="text-xs text-gray-400 whitespace-nowrap">Pagué $</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        autoFocus={focusPaidId === item.id}
                        value={
                          paidDrafts[item.id] ??
                          (item.paid_price != null ? item.paid_price.toLocaleString("es-AR") : "")
                        }
                        onChange={(e) => setPaidDrafts((d) => ({ ...d, [item.id]: e.target.value }))}
                        onBlur={() => savePaidPrice(item)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        }}
                        className="w-20 bg-transparent text-sm text-gray-700 focus:outline-none"
                      />
                    </label>
                    <div className="flex items-center bg-gray-50 rounded-xl" title="Unidades">
                      <button
                        onClick={() => changeUnits(item, item.units - 1)}
                        disabled={item.units <= 1}
                        className="p-2 text-gray-400 hover:text-pink-500 disabled:opacity-30 transition-colors"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="text-sm font-semibold text-gray-700 w-7 text-center">×{item.units}</span>
                      <button
                        onClick={() => changeUnits(item, item.units + 1)}
                        className="p-2 text-gray-400 hover:text-pink-500 transition-colors"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => handleDelete(item)}
                      title="Eliminar"
                      className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Total gastado, fijo abajo para ir haciendo la cuenta en el súper */}
      {purchased.length > 0 && (
        <div className="fixed bottom-4 inset-x-4 lg:left-72 z-40 flex justify-center pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 bg-gray-900 text-white rounded-full shadow-xl px-5 py-3">
            <ShoppingCart size={18} className="text-pink-300" />
            <span className="text-sm text-gray-300">Llevás gastado</span>
            <span className="text-lg font-bold">{money(spent)}</span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={clearOpen}
        title="¿Limpiar comprados?"
        message={`Se van a borrar los ${purchased.length} ítem(s) comprados de la lista y el total gastado vuelve a $0. Esta acción no se puede deshacer.`}
        confirmLabel="Limpiar"
        danger
        loading={clearing}
        onConfirm={handleClear}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}
