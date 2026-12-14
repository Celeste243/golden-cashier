# Golden Cashier

Sistema Integral de Caja y Gestión de Turno desarrollado con React, TypeScript y Vite.

## Funcionalidades

- Catálogo de productos desde DummyJSON con imagen, SKU, categorías por tags y ofertas
- Búsqueda por nombre o SKU y filtro por categoría
- Cotización del dólar en vivo (oficial o blue) con DolarApi
- Carrito con validación de stock y total en ARS y USD
- Medios de pago: Efectivo (5% de descuento), Débito, Transferencia / QR y Crédito (15% de recargo)
- Cálculo de vuelto en tiempo real para pagos en efectivo
- Stock persistente en localStorage con botón para reponer el stock inicial
- Arqueo de caja del turno con métricas y cierre de caja
- Comprobante imprimible o exportable a PDF

## Arquitectura

- src/components: componentes de interfaz
- src/hooks: useProducts, useCart, useExchangeRate y useCashRegister
- src/types: interfaces y tipos de TypeScript
- src/App.tsx: composición de los hooks y la interfaz

## Cómo ejecutarlo

1. Instalar las dependencias: npm install
2. Iniciar el servidor de desarrollo: npm run dev
3. Generar el build de producción: npm run build