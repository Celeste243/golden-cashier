import { useEffect, useState } from 'react';
import { CartPanel } from './components/CartPanel';
import { CashRegisterPanel } from './components/CashRegisterPanel';
import { CategoryFilter } from './components/CategoryFilter';
import { Header } from './components/Header';
import { PrintableReceipt } from './components/PrintableReceipt';
import { ProductCard } from './components/ProductCard';
import { useCart } from './hooks/useCart';
import { useCashRegister } from './hooks/useCashRegister';
import { useExchangeRate } from './hooks/useExchangeRate';
import { useProducts } from './hooks/useProducts';
import type { StoreCategory } from './types/pos';

export function App() {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<
    StoreCategory | 'Todas'
  >('Todas');
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  const exchange = useExchangeRate();
  const catalog = useProducts();
  const cart = useCart(exchange.sellRateArs);
  const shift = useCashRegister();
  const { syncCartWithStock } = cart;

  useEffect(() => {
    syncCartWithStock(catalog.products);
  }, [catalog.products, syncCartWithStock]);

  const filteredProducts = catalog.products.filter((product) => {
    const matchesCategory =
      selectedCategory === 'Todas' || product.category === selectedCategory;
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) {
      return matchesCategory;
    }
    const matchesTitle = product.title.toLowerCase().includes(normalizedQuery);
    const matchesSku = product.sku.toLowerCase().includes(normalizedQuery);
    return matchesCategory && (matchesTitle || matchesSku);
  });

  const handleConfirmSale = (): void => {
    if (!cart.canCheckout) {
      return;
    }

    const lineItems = cart.toSaleLineItems();
    const ticket = shift.recordSale({
      items: lineItems,
      paymentMethod: cart.paymentMethod,
      paymentModifierPercent: cart.paymentModifierPercent,
      subtotalUsd: cart.subtotalUsd,
      totalUsd: cart.totalUsd,
      totalArs: cart.totalArs,
      exchangeRateUsed: exchange.sellRateArs,
      amountPaidArs:
        cart.paymentMethod === 'cash' ? cart.amountPaidArs : undefined,
      changeArs: cart.paymentMethod === 'cash' ? cart.changeArs : undefined,
    });

    catalog.deductStockFromSale(lineItems);
    cart.clearCart();
    setCheckoutNotice(`Venta registrada — Ticket #${ticket.ticketNumber}`);
  };

  const handleRestock = (): void => {
    catalog.restockInitialInventory();
    setCheckoutNotice('Inventario repuesto al stock inicial.');
  };

  const handleCloseShift = (): void => {
    shift.closeShift();
    setCheckoutNotice('Turno cerrado y arqueo reiniciado.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        dollarType={exchange.dollarType}
        onDollarTypeChange={exchange.setDollarType}
        sellRateArs={exchange.sellRateArs}
        loadingRate={exchange.loading}
        rateError={exchange.error}
        onRefreshRate={exchange.refreshRate}
        onRestockInventory={handleRestock}
      />

      <main className="mx-auto max-w-7xl px-4 py-6">
        {checkoutNotice && (
          <div className="mb-4 rounded border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm text-emerald-900">
            {checkoutNotice}
          </div>
        )}

        {catalog.error && (
          <div className="mb-4 rounded border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
            {catalog.error}
          </div>
        )}

        <CategoryFilter
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {catalog.loading ? (
          <p className="py-10 text-center text-slate-600">
            Cargando catálogo de productos...
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    sellRateArs={exchange.sellRateArs}
                    onAddToCart={(item) => {
                      const ok = cart.addToCart(item, 1);
                      if (!ok) {
                        setCheckoutNotice(
                          `Sin stock suficiente para ${item.title}.`
                        );
                      }
                    }}
                  />
                ))}
              </div>
            </section>

            <aside className="space-y-6 lg:col-span-5">
              <CartPanel
                items={cart.items}
                paymentMethod={cart.paymentMethod}
                onPaymentMethodChange={cart.setPaymentMethod}
                amountPaidArsInput={cart.amountPaidArsInput}
                onAmountPaidChange={cart.setAmountPaidArsInput}
                subtotalUsd={cart.subtotalUsd}
                paymentModifierPercent={cart.paymentModifierPercent}
                totalUsd={cart.totalUsd}
                totalArs={cart.totalArs}
                changeArs={cart.changeArs}
                isCashInsufficient={cart.isCashInsufficient}
                canCheckout={cart.canCheckout}
                onUpdateQuantity={cart.updateQuantity}
                onRemoveItem={cart.removeFromCart}
                onConfirmSale={handleConfirmSale}
              />

              <CashRegisterPanel
                tickets={shift.tickets}
                summary={shift.summary}
                selectedTicketId={shift.selectedTicket?.id ?? null}
                onSelectTicket={shift.selectTicketForReceipt}
                onCloseShift={handleCloseShift}
              />

              <PrintableReceipt ticket={shift.selectedTicket} />
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;