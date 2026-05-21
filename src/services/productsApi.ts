export type ContinenteProduct = {
    id: string;
    name: string;
    price: number;
    priceText: string;
    unitPrice?: string | null;
    image?: string | null;
    url?: string | null;
    supermarket: string;
  };
  
  const API_URL = process.env.EXPO_PUBLIC_API_URL;
  
  export async function searchContinenteProducts(query: string) {
    if (!API_URL) {
      throw new Error('EXPO_PUBLIC_API_URL não configurado.');
    }
  
    const response = await fetch(
      `${API_URL}/api/products/search?q=${encodeURIComponent(query)}`
    );
  
    if (!response.ok) {
      throw new Error('Erro ao pesquisar produtos.');
    }
  
    const data = await response.json();
  
    return data.products as ContinenteProduct[];
  }