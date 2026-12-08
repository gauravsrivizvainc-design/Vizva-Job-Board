import { JobSourceConnector, ConnectionStatus } from "./types";
import { greenhouseConnector } from "./greenhouse";
import { leverConnector } from "./lever";
import { reedConnector } from "./reed";
import { jsearchConnector } from "./jsearch";
import { glassdoorConnector } from "./glassdoor";
import { activeAtsConnector } from "./active-ats";
import { linkedinRapidConnector } from "./linkedin-rapid";

function createStubConnector(
  key: string,
  name: string,
  category: JobSourceConnector["category"],
  connectionStatus: ConnectionStatus,
  description: string
): JobSourceConnector {
  return {
    key,
    name,
    category,
    connectionStatus,
    description,
    async fetchJobs() {
      return [];
    },
  };
}

export const ALL_CONNECTORS: JobSourceConnector[] = [
  greenhouseConnector,
  leverConnector,
  reedConnector,
  jsearchConnector,
  glassdoorConnector,
  activeAtsConnector,
  linkedinRapidConnector,
  createStubConnector("ashby", "Ashby", "ATS", "CONNECTED", "Public Ashby job board API (configure board slug in Source Management)."),
  createStubConnector("govuk", "GOV.UK Find a Job", "Government", "REQUIRES_CREDENTIALS", "DWP Find a Job partner feed — requires API credentials."),
  createStubConnector("nhs_jobs", "NHS Jobs", "Government", "REQUIRES_CREDENTIALS", "NHS Jobs XML/API feed — requires employer/partner feed configuration."),
  createStubConnector("civil_service", "Civil Service Jobs", "Government", "MANUAL_IMPORT_ONLY", "No public unauthenticated API; use Manual Job URL Import."),
  createStubConnector("linkedin", "LinkedIn Jobs", "JobBoard", "PARTNER_API_ONLY", "Restricted to LinkedIn Talent Solutions partners; use Manual Job URL Import."),
  createStubConnector("indeed_uk", "Indeed UK", "JobBoard", "PARTNER_API_ONLY", "Restricted to Indeed Publisher/Partner API; use Manual Job URL Import."),
  createStubConnector("cv_library", "CV-Library", "JobBoard", "REQUIRES_CREDENTIALS", "Requires CV-Library partner API credentials."),
  createStubConnector("totaljobs", "Totaljobs", "JobBoard", "REQUIRES_CREDENTIALS", "Requires StepStone/Totaljobs partner API credentials."),
  createStubConnector("cwjobs", "CWJobs", "JobBoard", "REQUIRES_CREDENTIALS", "Requires CWJobs partner API credentials."),
  createStubConnector("wttj", "Welcome to the Jungle", "JobBoard", "REQUIRES_CREDENTIALS", "Requires WTTJ API credentials or public board URL."),
  createStubConnector("workday", "Workday", "ATS", "MANUAL_IMPORT_ONLY", "Employer-specific Workday tenants; use Manual Job URL Import."),
  createStubConnector("direct", "Direct Employer Pages", "Direct", "MANUAL_IMPORT_ONLY", "Paste any UK employer career page URL or JD text to import & analyse."),
];

export function getConnector(key: string): JobSourceConnector | undefined {
  return ALL_CONNECTORS.find((c) => c.key === key);
}
