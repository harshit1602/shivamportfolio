import { ChainProgress, Header } from "@/components/Chrome";
import { Journey } from "@/components/Journey";
import { Sections } from "@/components/Sections";
import { WorldLoader } from "@/components/WorldLoader";

export default function Page() {
  return (
    <>
      <WorldLoader />
      <Header />
      <Sections />
      <ChainProgress />
      <Journey />
    </>
  );
}
