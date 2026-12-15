import { ProductDetail } from "@/widgets/products";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  return <ProductDetail mode="edit" id={id} />;
}
