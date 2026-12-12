import type { PosProduct } from '../types/pos';

interface ProductCardProps {
  product: PosProduct;
  sellRateArs: number;
  onAddToCart: (product: PosProduct) => void;
}

export function ProductCard({
  product,
  sellRateArs,
  onAddToCart,
}: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;
  const hasDiscount = product.discountPercentage > 0;
  const finalPriceArs = Number(
    (product.discountedPriceUsd * sellRateArs).toFixed(2)
  );
  const originalPriceArs = Number(
    (product.priceUsd * sellRateArs).toFixed(2)
  );

  return (
    <article className="flex flex-col justify-between gap-3 rounded-lg border border-slate-300 bg-white p-4">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            {product.category}
          </span>
          {hasDiscount && (
            <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
              -{product.discountPercentage}% OFERTA
            </span>
          )}
        </div>

        <img
          src={product.thumbnail}
          alt={product.title}
          className="mb-3 h-32 w-full rounded-md object-cover"
        />

        <p className="text-xs text-slate-500">SKU: {product.sku}</p>
        <h3 className="mt-1 text-base font-semibold text-slate-900">
          {product.title}
        </h3>

        <div className="mt-2">
          {hasDiscount ? (
            <div className="flex items-baseline gap-2">
              <span className="text-xs text-slate-400 line-through">
                ${originalPriceArs.toLocaleString('es-AR')} ARS (USD{' '}
                {product.priceUsd.toFixed(2)})
              </span>
            </div>
          ) : null}
          <p className="text-base font-bold text-slate-900">
            ${finalPriceArs.toLocaleString('es-AR')} ARS
          </p>
          <p className="text-xs text-slate-600">
            USD {product.discountedPriceUsd.toFixed(2)}
          </p>
        </div>

        <p
          className={`mt-2 text-xs font-medium ${
            isOutOfStock ? 'text-red-600' : 'text-slate-600'
          }`}
        >
          {isOutOfStock
            ? 'Sin stock'
            : `Stock disponible: ${product.stock}`}
        </p>
      </div>

      <button
        type="button"
        disabled={isOutOfStock}
        onClick={() => onAddToCart(product)}
        className={`w-full rounded-md px-3 py-2 text-sm font-semibold text-white ${
          isOutOfStock
            ? 'cursor-not-allowed bg-slate-400'
            : 'cursor-pointer bg-emerald-600 hover:bg-emerald-700'
        }`}
      >
        {isOutOfStock ? 'Agotado' : '+ Agregar'}
      </button>
    </article>
  );
}