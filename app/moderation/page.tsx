import PageHeading from "../../components/PageHeading";
import ModerationQueue from "../../components/ModerationQueue";

export default function ModerationPage() {
  return (
    <>
      <PageHeading
        title="Центр модерації"
        subtitle="Запитання і відповіді, які AI не зміг перевірити впевнено, чекають рішення модератора."
      />
      <ModerationQueue />
    </>
  );
}
