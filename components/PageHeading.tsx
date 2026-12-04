type PageHeadingProps = { title: string; subtitle?: string };

export default function PageHeading({ title, subtitle }: PageHeadingProps) {
  return (
    <div className="mb-5">
      <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-xs text-[#8794a9]">{subtitle}</p>}
    </div>
  );
}
