import { redirect } from "next/navigation";

// /catalogs сразу открывает первую вкладку.
export default function CatalogsIndex() {
  redirect("/catalogs/materials");
}
