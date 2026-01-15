import { useState } from "react";
import {Card, TextContainer, Text, Button} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { useTranslation } from "react-i18next";
import { useQuery } from "react-query";

export function ProductsCard() {
  const shopify = useAppBridge();
  const { t } = useTranslation();
  const [isPopulating, setIsPopulating] = useState(false);
  const [products, setProducts] = useState([]);
  const productsCount = 101;

  const {
    data,
    refetch: refetchProductCount,
    isLoading: isLoadingCount,
  } = useQuery({
    queryKey: ["productCount"],
    queryFn: async () => {
      const response = await fetch("/api/products/count");
      return await response.json();
    },
    refetchOnWindowFocus: false,
  });

  const setPopulating = (flag) => {
    shopify.loading(flag);
    setIsPopulating(flag);
  };

  const handlePopulate = async () => {
      console.log('this is from handlepopulate function');
      setPopulating(true);
      console.log('before response');

      const response = await fetch("/api/products", { method: "POST" });
      console.log('after response');

    if (response.ok) {
      await refetchProductCount();

      shopify.toast.show(
        t("ProductsCard.productsCreatedToast", { count: productsCount })
      );
    } else {
      shopify.toast.show(t("ProductsCard.errorCreatingProductsToast"), {
        isError: true,
      });
    }

    setPopulating(false);
  };

  const handleListing = async () => {
      try {
          const response = await fetch("/api/list", { method: "GET" });
          if (!response.ok) {
              throw new Error("Failed to fetch data");
          }

          const data = await response.json();
          console.log(data);
          setProducts(data.products);
      } catch (e) {
          console.error(e + ' custom err message too');
      }
  }


  const clearProducts = () => {
      setProducts([]);
  }
  return (
    <Card
      title={t("ProductsCard.title")}
      sectioned
      primaryFooterAction={{
        content: t("ProductsCard.populateProductsButton", {
          count: productsCount,
        }),
        onAction: handlePopulate,
        loading: isPopulating,
      }}
    >
      <TextContainer spacing="loose">
        <p>{t("ProductsCard.description")}</p>
        <Text as="h4" variant="headingMd">
          {t("ProductsCard.totalProductsHeading")}
          <Text variant="bodyMd" as="p" fontWeight="semibold">
            {isLoadingCount ? "-" : data?.count}
          </Text>
        </Text>
          <Button onClick={clearProducts}>Clear products</Button>
          <Button onClick={handleListing}>List products</Button>
          <Button onClick={handlePopulate}>Populate products</Button>
          <div>
              {products.map(product => <p>{product.title}</p>)}
          </div>
      </TextContainer>
    </Card>
  );
}
