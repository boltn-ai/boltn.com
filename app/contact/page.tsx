import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { OPEN_TO } from "@/lib/profile";
import { ContactForm } from "./_components/contact-form";

export const metadata: Metadata = {
	title: "Contact",
	description:
		"Get in touch with Steve Bolton about platform engineering and AI enablement roles, or to compare notes.",
};

export default function ContactPage() {
	return (
		<>
			<PageHeader
				headline="Get in touch"
				subtitle="Hiring for platform or AI enablement leadership, or working on the same problems? Send a message and I will reply."
			/>

			<Section className="pt-0">
				<div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-8">
					<div className="md:col-span-7">
						<ContactForm />
					</div>

					<div className="md:col-span-4 md:col-start-9">
						<p className="border-t border-rule-2 pt-6 text-lg text-ink">{OPEN_TO}</p>
					</div>
				</div>
			</Section>
		</>
	);
}
