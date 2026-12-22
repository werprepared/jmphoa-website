import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/PageHeader";
import { requireApprovedUser } from "@/lib/authz";
import RichText from "@/components/RichText";

export const dynamic = "force-dynamic";

export default async function FaqPage() {
  await requireApprovedUser();
  // Newest first: cuid ids start with their creation time.
  const faqs = await prisma.faqItem.findMany({ orderBy: { id: "desc" } });

  return (
    <div>
      <PageHeader title="Frequently Asked Questions" />
      <div className="max-w-3xl mx-auto px-4 py-10">
        {faqs.length === 0 ? (
          <p className="text-muted">No FAQs have been added yet.</p>
        ) : (
          <div className="space-y-4">
            {faqs.map((f) => (
              <details key={f.id} className="bg-card border border-border rounded-lg p-4 group">
                <summary className="font-medium text-navy cursor-pointer list-none flex justify-between items-center">
                  {f.question}
                  <span className="text-primary group-open:rotate-180 transition-transform">⌄</span>
                </summary>
                <RichText html={f.answer} className="text-muted mt-2" />
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
