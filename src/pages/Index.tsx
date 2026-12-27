import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ProblemSection from "@/components/ProblemSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import FeaturesSection from "@/components/FeaturesSection";
import DemoSection from "@/components/DemoSection";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import BusinessContactSection from "@/components/BusinessContactSection";
import FAQSection from "@/components/FAQSection";
import SupportedFileTypes from "@/components/SupportedFileTypes";
import ArticleSection from "@/components/ArticleSection";
import ProductNarrativeSection from "@/components/ProductNarrativeSection";
import AnalyticsSection from "@/components/AnalyticsSection";
import SeoHead from "@/components/SeoHead";
import { absoluteUrl } from "@/config/product";
import { homepageSchema, homepageMetadata } from "@/lib/seo";
import { trackEvent } from "@/lib/analytics";
import { useEffect } from "react";
import { homepageFaqs } from "@/content/homepageFaqs";
import RoiCalculator from "@/components/RoiCalculator";
import TestimonialsSection from "@/components/TestimonialsSection";

const Index = () => {
  useEffect(() => {
    trackEvent("homepage_viewed", {
      landing_page: "/",
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SeoHead
        title={homepageMetadata.title}
        description={homepageMetadata.description}
        canonical={absoluteUrl()}
        schema={homepageSchema(homepageFaqs)}
      />
      <main>
      <Navbar />
      <HeroSection />
      <ProblemSection />
      <ProductNarrativeSection />
      <section aria-label="Free Downloads Organizer" className="mx-auto max-w-5xl px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
          <div>
            <h2 className="text-xl font-bold">Free Downloads Organizer</h2>
            <p className="text-sm text-muted-foreground">Compare categories, sizes and dates before sorting Downloads. No uploads or moves.</p>
            <p className="mt-2 break-all font-mono text-sm">invoice-april.pdf → Invoices/2025/04/invoice-april.pdf</p>
          </div>
          <a href="/free-downloads-organizer/" className="rounded-lg bg-gradient-primary px-5 py-3 font-semibold text-primary-foreground">Try the free Downloads organizer →</a>
        </div>
      </section>
      <FeaturesSection />
      <HowItWorksSection />
      <SupportedFileTypes />
      <AnalyticsSection event="demo_section_reached">
        <DemoSection />
      </AnalyticsSection>
      <TestimonialsSection />
      <RoiCalculator />
      <AnalyticsSection event="pricing_section_viewed">
        <PricingSection />
      </AnalyticsSection>
      <FAQSection />
      <ArticleSection />
      <BusinessContactSection />
      <Footer />
      </main>
    </div>

  );
};

export default Index;

