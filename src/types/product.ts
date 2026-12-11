
export type Category = 'Lácteos' | 'Bebidas' | 'Almacén';


export interface Product {
  id: number;
  name: string;
  price: number;
  category: Category;
  stock: number;
  image: string;
}


export interface CartItem extends Product {
  quantity: number;
}