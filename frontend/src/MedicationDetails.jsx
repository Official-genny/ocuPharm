import { useEffect, useState } from "react";
import "./MedicationDetails.css";

const labelSections = [
  ["Indications and usage", "indicationsAndUsage"],
  ["Warnings", "warnings"],
  ["Dosage and administration", "dosageAndAdministration"],
  ["Contraindications", "contraindications"],
  ["Adverse reactions", "adverseReactions"],
  ["Drug interactions", "drugInteractions"],
  ["Use in specific populations", "useInSpecificPopulations"],
  ["Overdosage", "overdosage"],
  ["Storage and handling", "storageAndHandling"],
  ["How supplied", "howSupplied"],
];

async function getApiData(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data.error || "The request could not be completed.",
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

function formatReceivedDate(date) {
  if (typeof date !== "string" || !/^\d{8}$/.test(date)) {
    return "Date not provided";
  }

  return `${date.slice(4, 6)}/${date.slice(6, 8)}/${date.slice(0, 4)}`;
}

function formatCacheDate(date) {
  const timestamp = new Date(date);

  if (Number.isNaN(timestamp.getTime())) {
    return "time unavailable";
  }

  return timestamp.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function LabelSection({ title, value, open }) {
  const paragraphs = Array.isArray(value) ? value : [value];
  const textParagraphs = paragraphs.filter(
    (paragraph) => typeof paragraph === "string" && paragraph.trim(),
  );

  if (textParagraphs.length === 0) {
    return null;
  }

  return (
    <details className="label-section" open={open}>
      <summary>{title}</summary>
      <div className="label-section-text">
        {textParagraphs.map((paragraph, index) => (
          <p key={`${title}-${index}`}>{paragraph}</p>
        ))}
      </div>
    </details>
  );
}

function AnalyticsPanel({ data }) {
  const maxOccurrences = Math.max(
    ...data.reactionCategories.map((category) => category.occurrences),
    1,
  );

  return (
    <div className="analytics-content">
      <div className="analytics-metrics">
        <article className="analytics-metric">
          <span>Saved reports</span>
          <strong>{data.summary.totalReports}</strong>
        </article>
        <article className="analytics-metric serious-metric">
          <span>Marked serious</span>
          <strong>{data.summary.seriousReports}</strong>
        </article>
        <article className="analytics-metric">
          <span>Not marked serious</span>
          <strong>{data.summary.nonSeriousReports}</strong>
        </article>
        <article className="analytics-metric">
          <span>Unknown seriousness</span>
          <strong>{data.summary.unknownSeriousnessReports}</strong>
        </article>
      </div>

      <section className="analytics-block">
        <div className="analytics-block-heading">
          <div>
            <h4>Reaction categories</h4>
            <p>
              Bars compare occurrences; unclassified terms are not yet mapped
              by OcuPharm’s reaction dictionary.
            </p>
          </div>
        </div>
        {data.reactionCategories.length > 0 ? (
          <div className="category-chart">
            {data.reactionCategories.map((category) => (
              <div className="category-row" key={category.category}>
                <span className="category-name">
                  {category.category.replace(/_/g, " ")}
                </span>
                <span
                  className="category-track"
                  role="img"
                  aria-label={`${category.occurrences} reaction occurrences`}
                >
                  <span
                    className="category-bar"
                    style={{
                      width: `${(category.occurrences / maxOccurrences) * 100}%`,
                    }}
                  />
                </span>
                <span className="category-count">
                  {category.occurrences}
                  <small>
                    {category.reports}{" "}
                    {category.reports === 1 ? "report" : "reports"}
                  </small>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="details-empty">
            No classified reactions have been saved for this medicine yet.
          </p>
        )}
      </section>

      <section className="analytics-block">
        <div className="analytics-block-heading">
          <div>
            <h4>Common reaction terms</h4>
            <p>
              Reports are distinct reports; occurrences are saved reaction
              entries.
            </p>
          </div>
        </div>
        {data.commonReactions.length > 0 ? (
          <div className="reaction-table-wrap">
            <table className="reaction-table">
              <thead>
                <tr>
                  <th scope="col">Reaction</th>
                  <th scope="col">Reports</th>
                  <th scope="col">Occurrences</th>
                </tr>
              </thead>
              <tbody>
                {data.commonReactions.map((reaction) => (
                  <tr key={reaction.term}>
                    <th scope="row">{reaction.term}</th>
                    <td>{reaction.reports}</td>
                    <td>{reaction.occurrences}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="details-empty">
            No named reaction terms have been saved for this medicine yet.
          </p>
        )}
      </section>

      <div className="analytics-caveat">
        <strong>How to read this</strong>
        <p>{data.dataCoverage}</p>
        <p>{data.interpretationNote}</p>
      </div>
    </div>
  );
}

function MedicationDetails({ medication }) {
  const [activeTab, setActiveTab] = useState("label");
  const [labelData, setLabelData] = useState(null);
  const [labelLoading, setLabelLoading] = useState(true);
  const [labelError, setLabelError] = useState("");
  const [labelRetry, setLabelRetry] = useState(0);
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportRefreshing, setReportRefreshing] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportPage, setReportPage] = useState(1);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [analyticsNotFound, setAnalyticsNotFound] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLabels() {
      setLabelLoading(true);
      setLabelError("");
      setLabelData(null);

      try {
        const data = await getApiData(
          `/api/v1/medications/${medication.rxcui}/labels`,
          { signal: controller.signal },
        );
        setLabelData(data);
      } catch (error) {
        if (error.name !== "AbortError") {
          setLabelError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLabelLoading(false);
        }
      }
    }

    loadLabels();
    return () => controller.abort();
  }, [medication.rxcui, labelRetry]);

  async function loadReports(page, refresh = false) {
    setReportLoading(true);
    setReportRefreshing(refresh);
    setReportError("");
    if (!refresh || page !== reportPage) {
      setReportData(null);
    }
    setReportPage(page);
    setAnalyticsData(null);
    setAnalyticsError("");
    setAnalyticsNotFound(false);

    try {
      const refreshQuery = refresh ? "&refresh=true" : "";
      const data = await getApiData(
        `/api/v1/medications/${medication.rxcui}/events?page=${page}${refreshQuery}`,
      );
      setReportData(data);
    } catch (error) {
      setReportError(error.message);
    } finally {
      setReportLoading(false);
      setReportRefreshing(false);
    }
  }

  function showReports() {
    setActiveTab("reports");
  }

  async function loadAnalytics() {
    setAnalyticsLoading(true);
    setAnalyticsError("");
    setAnalyticsNotFound(false);

    try {
      const data = await getApiData(
        `/api/v1/medications/${medication.rxcui}/analytics`,
      );
      setAnalyticsData(data);
    } catch (error) {
      if (error.status === 404) {
        setAnalyticsNotFound(true);
      } else {
        setAnalyticsError(error.message);
      }
    } finally {
      setAnalyticsLoading(false);
    }
  }

  function showAnalytics() {
    setActiveTab("analytics");

    if (
      !analyticsData &&
      !analyticsLoading &&
      !analyticsError &&
      !analyticsNotFound
    ) {
      loadAnalytics();
    }
  }

  return (
    <section className="medication-details" aria-labelledby="details-heading">
      <div className="details-heading">
        <span className="details-rx-mark" aria-hidden="true">
          Rx
        </span>
        <div className="details-heading-copy">
          <p className="section-kicker">MEDICATION DETAILS</p>
          <h3 id="details-heading">{medication.name}</h3>
          <p className="details-subtitle">
            {medication.tty} <span>·</span> RxCUI {medication.rxcui}
          </p>
        </div>
      </div>

      <div className="details-tabs" role="tablist" aria-label="Medication information">
        <button
          id="label-tab"
          className={activeTab === "label" ? "active" : ""}
          type="button"
          role="tab"
          aria-selected={activeTab === "label"}
          aria-controls="label-panel"
          onClick={() => setActiveTab("label")}
        >
          FDA label
        </button>
        <button
          id="reports-tab"
          className={activeTab === "reports" ? "active" : ""}
          type="button"
          role="tab"
          aria-selected={activeTab === "reports"}
          aria-controls="reports-panel"
          onClick={showReports}
        >
          Adverse-event reports
        </button>
        <button
          id="analytics-tab"
          className={activeTab === "analytics" ? "active" : ""}
          type="button"
          role="tab"
          aria-selected={activeTab === "analytics"}
          aria-controls="analytics-panel"
          onClick={showAnalytics}
        >
          Analytics
        </button>
      </div>

      {activeTab === "label" && (
        <div
          className="details-panel"
          id="label-panel"
          role="tabpanel"
          aria-labelledby="label-tab"
        >
          {labelLoading && (
            <p className="details-loading" role="status">
              Loading FDA label information…
            </p>
          )}

          {labelError && (
            <div className="details-error" role="alert">
              <p>{labelError}</p>
              <button
                type="button"
                onClick={() => setLabelRetry((attempt) => attempt + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {labelData && (
            <>
              <div className="label-source-row">
                <span>Source: {labelData.source}</span>
                <span>
                  {labelData.returnedResults}{" "}
                  {labelData.returnedResults === 1 ? "label" : "labels"}
                </span>
              </div>
              {labelData.labels.map((label, index) => {
                const availableSections = labelSections.filter(
                  ([, key]) => label[key],
                );

                return (
                  <article
                    className="label-card"
                    key={`${label.rxcui}-${index}`}
                  >
                    <p className="label-card-title">
                      FDA label {index + 1}
                      {labelData.labels.length > 1 && (
                        <span> of {labelData.labels.length}</span>
                      )}
                    </p>
                    {availableSections.length > 0 ? (
                      availableSections.map(([title, key], sectionIndex) => (
                        <LabelSection
                          key={key}
                          title={title}
                          value={label[key]}
                          open={sectionIndex === 0}
                        />
                      ))
                    ) : (
                      <p className="details-empty">
                        This label did not provide the supported sections.
                      </p>
                    )}
                  </article>
                );
              })}
            </>
          )}
        </div>
      )}

      {activeTab === "reports" && (
        <div
          className="details-panel"
          id="reports-panel"
          role="tabpanel"
          aria-labelledby="reports-tab"
        >
          <div className="report-context">
            <strong>About these reports</strong>
            <p>
              These are reports submitted to FDA, not proof that this medicine
              caused a reaction. OcuPharm saves fetched summaries so repeat
              visits can load quickly; use Refresh from FDA to check for newer
              reports.
            </p>
          </div>

          {!reportData && !reportLoading && !reportError && (
            <div className="reports-start">
              <p>
                Load the first page of reports for this medication. Each page
                contains up to 20 reports.
              </p>
              <button type="button" onClick={() => loadReports(1)}>
                Load reports
              </button>
            </div>
          )}

          {reportLoading && (
            <p className="details-loading" role="status">
              {reportRefreshing
                ? "Refreshing this page from openFDA. Your current results remain visible."
                : "Checking saved reports first. A first-time FDA request may take longer."}
            </p>
          )}

          {reportError && (
            <div className="details-error" role="alert">
              <p>{reportError}</p>
              <button type="button" onClick={() => loadReports(reportPage)}>
                Try again
              </button>
            </div>
          )}

          {reportData && (
            <>
              <div className="report-page-summary">
                <div className="report-page-stats">
                  <span>
                    Showing {reportData.returnedReports} reports on page{" "}
                    {reportData.page} of {reportData.totalPages}
                  </span>
                  <span>
                    {reportData.cacheSource === "saved reports"
                      ? `${reportData.totalReports} reports saved in OcuPharm`
                      : `${reportData.totalReports} total FDA reports`}
                  </span>
                </div>
                <div className="report-page-actions">
                  <span>
                    {reportData.cached ? "Cached" : "Retrieved"}{" "}
                    {formatCacheDate(reportData.cachedAt)}
                  </span>
                  <button
                    className="refresh-reports-button"
                    type="button"
                    disabled={reportLoading}
                    onClick={() => loadReports(reportData.page, true)}
                  >
                    {reportRefreshing ? "Refreshing…" : "Refresh from FDA"}
                  </button>
                </div>
              </div>

              {reportData.events.length > 0 ? (
                <div className="report-list">
                  {reportData.events.map((event) => {
                    const reactions = [
                      ...(event.reactions || []),
                      ...(event.unclassifiedReactions || []),
                    ];
                    const seriousness =
                      event.serious === "1"
                        ? "Serious"
                        : event.serious === "2"
                          ? "Not marked serious"
                          : "Seriousness unknown";

                    return (
                      <article
                        className="report-card"
                        key={event.reportId}
                      >
                        <div className="report-card-heading">
                          <div>
                            <p className="report-id">
                              FDA report {event.reportId}
                            </p>
                            <p className="report-date">
                              Received {formatReceivedDate(event.receivedDate)}
                            </p>
                          </div>
                          <span
                            className={`seriousness-badge ${
                              event.serious === "1" ? "is-serious" : ""
                            }`}
                          >
                            {seriousness}
                          </span>
                        </div>

                        <div className="reaction-list">
                          {reactions.length > 0 ? (
                            reactions.map((reaction, index) => (
                              <span
                                className="reaction-tag"
                                key={`${event.reportId}-${reaction.term}-${index}`}
                              >
                                {reaction.term || "Unnamed reaction"}
                                {reaction.organCategory && (
                                  <small>
                                    {reaction.organCategory.replace(/_/g, " ")}
                                  </small>
                                )}
                              </span>
                            ))
                          ) : (
                            <p className="details-empty">
                              No reaction terms were included in this report.
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="details-empty">
                  No reports were returned on this page. This can happen when
                  route-aware filtering removes reports from the display.
                </p>
              )}

              {reportData.totalPages > 1 && (
                <div className="report-pagination">
                  <button
                    type="button"
                    disabled={reportLoading || reportData.page <= 1}
                    onClick={() => loadReports(reportData.page - 1)}
                  >
                    Previous
                  </button>
                  <span>
                    Page {reportData.page} of {reportData.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={
                      reportLoading ||
                      reportData.page >= reportData.totalPages
                    }
                    onClick={() => loadReports(reportData.page + 1)}
                  >
                    Next page
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === "analytics" && (
        <div
          className="details-panel"
          id="analytics-panel"
          role="tabpanel"
          aria-labelledby="analytics-tab"
        >
          {analyticsLoading && (
            <p className="details-loading" role="status">
              Loading analytics from saved reports…
            </p>
          )}

          {analyticsNotFound && (
            <div className="analytics-empty-state">
              <span className="analytics-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M4 19.5h16M6.5 16V10m5.5 6V5m5.5 11v-3" />
                </svg>
              </span>
              <h4>No saved reports yet</h4>
              <p>
                Analytics appear after OcuPharm has fetched and saved an
                adverse-event report page for this medicine.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("reports")}
              >
                Go to adverse-event reports
              </button>
            </div>
          )}

          {analyticsError && (
            <div className="details-error" role="alert">
              <p>{analyticsError}</p>
              <button type="button" onClick={loadAnalytics}>
                Try again
              </button>
            </div>
          )}

          {analyticsData && <AnalyticsPanel data={analyticsData} />}
        </div>
      )}
    </section>
  );
}

export default MedicationDetails;
