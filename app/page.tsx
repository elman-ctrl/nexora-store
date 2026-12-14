"use client";
import { useState, useEffect } from "react";
import {
  Heart,
  ShoppingBag,
  ArrowUpRight,
  Search,
  Plus,
  Minus,
  Sun,
  Moon,
  ArrowLeft,
  AudioLines,
} from "lucide-react";
import type { Product } from "@prisma/client";

type Bag = Record<string, number>;
type Order = {
  id: string;
  total: number;
  items: { name: string; qty: number }[];
};
const api = "/api/store";
export default function Shop() {
  const [products, set] = useState<Product[]>([]),
    [bag, B] = useState<Bag>({}),
    [saved, S] = useState<string[]>([]),
    [view, V] = useState(""),
    [filter, F] = useState("All"),
    [query, Q] = useState(""),
    [dark, D] = useState(false),
    [message, M] = useState(""),
    [busy, W] = useState(false),
    [key, K] = useState(""),
    [orders, O] = useState<Order[] | null>(null),
    [ready, R] = useState(false);
  async function load() {
    try {
      const r = await fetch(api);
      if (!r.ok) throw Error();
      set(await r.json());
    } catch {
      M("Catalog unavailable. Please reload.");
    }
  }
  useEffect(() => {
    function read() {
      K("");
      O(null);
      V(location.hash.slice(1));
      M("");
      Q("");
      F("All");
      window.scrollTo(0, 0);
    }
    read();
    window.addEventListener("hashchange", read);
    try {
      const state = JSON.parse(localStorage.getItem("nexora") || "{}");
      B(state.bag || {});
      S(state.saved || []);
      D(!!state.dark);
    } catch {}
    R(true);
    load();
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("nexora", JSON.stringify({ bag, saved, dark }));
      } catch {}
  }, [bag, saved, dark, ready]);
  const item = products.find((p) => view === "product/" + p.id);
  const lines = products.filter((p) => bag[p.id]);
  const total = lines.reduce((s, p) => s + p.price * bag[p.id], 0);
  const count = Object.values(bag).reduce((a, b) => a + b, 0);
  function change(p: Product, delta: number) {
    const next = { ...bag },
      n = (next[p.id] || 0) + delta;
    if (n > 0) next[p.id] = n;
    else delete next[p.id];
    B(next);
    M("");
  }
  function favorite(p: Product) {
    const active = saved.includes(p.id);
    return (
      <button
        aria-label={"Save " + p.name}
        aria-pressed={active}
        onClick={() =>
          S(active ? saved.filter((id) => id !== p.id) : [...saved, p.id])
        }
      >
        <Heart fill={active ? "currentColor" : "none"} />
      </button>
    );
  }
  function add(p: Product) {
    const limit = (bag[p.id] || 0) >= Math.min(p.stock, 99);
    return (
      <button
        className="cta"
        disabled={limit}
        onClick={() => {
          change(p, 1);
          location.hash = "bag";
        }}
      >
        {!p.stock ? "Sold out" : limit ? "Limit reached" : "Add to bag"}{" "}
        <Plus />
      </button>
    );
  }
  async function checkout() {
    W(true);
    M("");
    try {
      const r = await fetch(api, { method: "POST", body: JSON.stringify(bag) });
      const data = await r.json();
      if (r.ok) {
        B({});
        M("Demo order " + data.id + " recorded. No charge was made.");
      } else M(data.error);
      await load();
    } catch {
      M("Order status unknown. Check with the store before retrying.");
    } finally {
      W(false);
    }
  }
  async function manage(body?: { id: string; stock: number }) {
    M("");
    try {
      const headers = { "x-admin-key": key };
      if (body) {
        const res = await fetch(api, {
          method: "PATCH",
          headers,
          body: JSON.stringify(body),
        });
        if (!res.ok) throw Error();
        M("Inventory updated.");
        await load();
      }
      const r = await fetch(api + "?orders", { headers });
      if (!r.ok) throw Error();
      O(await r.json());
    } catch {
      O(null);
      M("Check your admin key and connection.");
    }
  }
  const shown = products.filter(
    (p) =>
      (view !== "saved" || saved.includes(p.id)) &&
      (filter === "All" || p.category === filter) &&
      [p.name, p.category, p.spec]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className={dark ? "dark" : ""}>
      <main>
        <header className="flex items-center gap-4">
          <a href="#" className="logo">
            <AudioLines />
            nexora
          </a>
          <a className="ml-auto" href="#shop">
            Shop
          </a>
          <button aria-label="Theme" onClick={() => D(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <a aria-label="Favorites" href="#saved">
            <Heart />
            {saved.length || ""}
          </a>
          <a className="bag" aria-label="Bag" href="#bag">
            <ShoppingBag />
            {count}
          </a>
        </header>
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        {view && (
          <a className="back" href="#">
            <ArrowLeft /> Storefront
          </a>
        )}
        {item ? (
          <section className="detail grid md:grid-cols-2 gap-10 items-center">
            <div className="image">
              <img src={"/" + item.id + ".svg"} alt={item.name} />
            </div>
            <div>
              <small>{item.category}</small>
              <h1>{item.name}</h1>
              <h2>${item.price}</h2>
              <p>{item.spec}</p>
              <p>{item.stock} in stock</p>
              <div className="flex gap-5">
                {add(item)}
                {favorite(item)}
              </div>
            </div>
          </section>
        ) : view === "bag" ? (
          <section>
            <h2>Your bag</h2>
            {lines.map((p) => (
              <div className="row" key={p.id}>
                <img width="90" src={"/" + p.id + ".svg"} alt="" />
                <strong>{p.name}</strong>
                <button
                  aria-label="Decrease"
                  disabled={busy}
                  onClick={() => change(p, -1)}
                >
                  <Minus />
                </button>
                {bag[p.id]}
                <button
                  aria-label="Increase"
                  disabled={busy || bag[p.id] >= Math.min(p.stock, 99)}
                  onClick={() => change(p, 1)}
                >
                  <Plus />
                </button>
                <b>${bag[p.id] * p.price}</b>
              </div>
            ))}
            {count ? (
              <>
                <h2>Total ${total}</h2>
                <p>Simulation only. No payment or shipping.</p>
                <button
                  className="cta"
                  disabled={
                    busy ||
                    !lines.length ||
                    lines.some((p) => bag[p.id] > p.stock)
                  }
                  onClick={checkout}
                >
                  Place demo order
                </button>
              </>
            ) : (
              <a href="#shop">
                Browse products <ArrowUpRight />
              </a>
            )}
          </section>
        ) : view === "admin" ? (
          <section>
            <h2>Store management</h2>
            {orders === null ? (
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  manage();
                }}
              >
                <input
                  required
                  type="password"
                  placeholder="Admin key"
                  value={key}
                  onChange={(e) => K(e.target.value)}
                />
                <button>Unlock</button>
              </form>
            ) : (
              <>
                <button
                  onClick={() => {
                    K("");
                    O(null);
                  }}
                >
                  Lock dashboard
                </button>
                {products.map((p) => (
                  <form
                    key={p.id + p.name + p.stock}
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      manage({
                        id: p.id,
                        stock: Number(
                          new FormData(e.currentTarget).get("stock"),
                        ),
                      });
                    }}
                  >
                    <strong>{p.name}</strong>
                    <input
                      aria-label={p.name}
                      type="number"
                      min="0"
                      max="9999"
                      name="stock"
                      required
                      defaultValue={p.stock}
                    />
                    <button>Update</button>
                  </form>
                ))}
                <h2>Recent orders</h2>
                {orders.map((o) => (
                  <p key={o.id}>
                    {o.id} ·{" "}
                    {o.items.map((i) => i.name + " × " + i.qty).join(", ")} · $
                    {o.total}
                  </p>
                ))}
              </>
            )}
          </section>
        ) : (
          <>
            {!view && (
              <section className="hero">
                <div>
                  <small>01 / AUDIO COLLECTION</small>
                  <h1>
                    Arc One<span>.</span>
                  </h1>
                  <p>Over-ear headphones with 40 hours of playtime.</p>
                  <a className="cta" href="#product/arc">
                    Explore Arc One <ArrowUpRight />
                  </a>
                </div>
                <img src="/arc.svg" alt="Graphite Arc One headphones" />
              </section>
            )}
            <div className="toolbar flex justify-between flex-wrap items-center gap-3">
              <h2>{view === "saved" ? "Favorites" : "Shop the collection"}</h2>
              <label>
                <Search />
                <input
                  placeholder="Search gear"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
              </label>
            </div>
            <div className="filters flex gap-2 flex-wrap">
              {["All", "Audio", "Networking", "Workspace"].map((c) => (
                <button
                  key={c}
                  aria-pressed={filter === c}
                  onClick={() => F(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {shown.map((p) => (
                <article key={p.id}>
                  <div className="image">
                    <a href={"#product/" + p.id}>
                      <img alt={p.name} src={"/" + p.id + ".svg"} />
                    </a>
                    {favorite(p)}
                  </div>
                  <div className="flex justify-between mt-3">
                    <a href={"#product/" + p.id}>
                      <b>{p.name}</b>
                    </a>
                    <b>${p.price}</b>
                  </div>
                  <small>{p.stock ? p.category : "Sold out"}</small>
                </article>
              ))}
            </div>
            {!shown.length && (
              <p>
                {products.length ? "No matching products." : "Loading catalog…"}
              </p>
            )}
          </>
        )}
        <footer className="flex justify-between">
          <span>Nexora · Demo store · USD</span>
          <a href="#admin">Admin</a>
        </footer>
      </main>
    </div>
  );
}
