import PageHeading from "../../components/PageHeading";
import Link from "next/link";
import AskForm from "../../components/AskForm";

export default function AskPage() {
  return <>
    <PageHeading title="Створити запитання" subtitle="Опиши проблему — спільнота допоможе знайти відповідь." /><div className="mb-4 text-[10px] text-[#9aa5b5]"><Link href="/" className="hover:text-[#5145e5]">Головна</Link> / Створити запитання</div><AskForm /></>;
}
