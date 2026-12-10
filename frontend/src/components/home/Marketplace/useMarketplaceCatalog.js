import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL, BACKEND_API_URI } from '../../../utils/constants';

export function productCategory(product) {
  return product.categoryId?._id || product.categoryId;
}

export function matchesSearch(product, term) {
  const values = [product.title, product.description, product.categoryId?.name, product.sellerId?.username];
  return values.some((value) => typeof value === 'string' && value.toLocaleLowerCase().includes(term));
}

export default function useMarketplaceCatalog() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [request, setRequest] = useState(0);
  const [loading, setLoading] = useState(true);
  const [productsError, setProductsError] = useState(false);
  const [categoriesError, setCategoriesError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    setLoading(true);
    setProductsError(false);
    setCategoriesError(false);

    Promise.allSettled([
      axios.get(BACKEND_API_URI + '/products', config),
      axios.get(BACKEND_API_URI + '/categories', config),
    ]).then(([productsResult, categoriesResult]) => {
      if (controller.signal.aborted) return;

      if (productsResult.status === 'fulfilled' && Array.isArray(productsResult.value.data.data)) {
        setProducts(productsResult.value.data.data.map((product) => ({
          ...product,
          imageUrl: !product.image ? '' : /^https?:\/\//i.test(product.image)
            ? product.image
            : API_BASE_URL + '/uploads/' + product.image,
        })));
      } else {
        setProductsError(true);
      }

      if (categoriesResult.status === 'fulfilled' && Array.isArray(categoriesResult.value.data.data)) {
        setCategories(categoriesResult.value.data.data);
      } else {
        setCategoriesError(true);
      }
      setLoading(false);
    });

    return () => controller.abort();
  }, [request]);

  return {
    products, categories, loading, productsError, categoriesError,
    retry: () => setRequest((value) => value + 1),
  };
}
