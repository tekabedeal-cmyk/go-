import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { AccountView } from "./components/AccountView";
import { CartDrawer } from "./components/CartDrawer";
import { CheckoutView } from "./components/CheckoutView";
import { HomeView } from "./components/HomeView";
import { MenuView } from "./components/MenuView";
import { MobileTabBar, Navbar } from "./components/Navbar";
import { OrdersView } from "./components/OrdersView";
import { PaymentView } from "./components/PaymentView";
import { TrackingView } from "./components/TrackingView";
import { StoreProvider, useStore } from "./context/StoreContext";
import { KITCHEN_INFO } from "./data/menu";

function StartupLoadingPage() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const startedAt = useRef(Date.now());
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const frameWindow = frameRef.current?.contentWindow;
    if (!frameWindow) return;

    const handleFinished = () => setFinished(true);
    const finishAnimation = () => {
      (frameRef.current?.contentWindow as (Window & { finishLoading?: () => void }) | null)
        ?.finishLoading?.();
    };
    frameWindow.addEventListener("splashdone", handleFinished, { once: true });
    const finishTimer = window.setTimeout(finishAnimation, 3100);
    const hideTimer = window.setTimeout(() => setFinished(true), 4000);

    return () => {
      window.clearTimeout(finishTimer);
      window.clearTimeout(hideTimer);
      frameWindow.removeEventListener("splashdone", handleFinished);
    };
  }, []);

  const handleFrameLoad = () => {
    if (Date.now() - startedAt.current >= 3100) {
      (frameRef.current?.contentWindow as (Window & { finishLoading?: () => void }) | null)
        ?.finishLoading?.();
    }
  };

  if (finished) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-[#ff7500]" role="status" aria-label="Go Delivery is loading">
      <iframe
        ref={frameRef}
        src={`${import.meta.env.BASE_URL}go-delivery-loading.html`}
        title="Go Delivery loading animation"
        onLoad={handleFrameLoad}
        className="block h-full w-full border-0"
      />
    </div>
  );
}

function AppShell() {
  const { view, toast, dismissToast, navigate } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Navbar />

      <main className="flex-1">
        {view === "home" && <HomeView />}
        {view === "menu" && <MenuView />}
        {view === "checkout" && <CheckoutView />}
        {view === "payment" && <PaymentView />}
        {view === "tracking" && <TrackingView />}
        {view === "orders" && <OrdersView />}
        {view === "account" && <AccountView />}
      </main>

      <footer className="hidden md:block border-t border-line bg-surface">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-bold text-cocoa">
              Go Foodie
            </span>
            <span aria-hidden="true">·</span>
            <span>{KITCHEN_INFO.address}</span>
            <span aria-hidden="true">·</span>
            <span>{KITCHEN_INFO.hours}</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate("menu")}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => navigate("orders")}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => navigate("account")}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Help &amp; FAQ
            </button>
          </div>
        </div>
      </footer>

      <MobileTabBar />
      <CartDrawer />
      <StartupLoadingPage />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[calc(100%-2rem)]"
        >
          <div
            className={`px-4 py-3 rounded-xl shadow-lg flex items-center justify-between gap-3 text-sm font-medium animate-sheet-in ${
              toast.tone === "success"
                ? "bg-success text-white"
                : toast.tone === "danger"
                  ? "bg-danger text-white"
                  : "bg-near-black text-white"
            }`}
          >
            <span className="truncate">{toast.message}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="p-1 opacity-80 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
