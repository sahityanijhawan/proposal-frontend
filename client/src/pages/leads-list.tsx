import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, MapPin, Phone, Mail, Calendar, FileText, Download } from "lucide-react";
import { Link } from "wouter";

interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  addressLat: string;
  addressLng: string;
  energyConsultant: string;
  consultantPhone: string;
  consultantEmail: string;
  utilityProvider: string;
  rateType: string;
  averageBill: string;
  systemAddon: string;
  systemRemoval: string;
  usageInfoFiles: string[];
  discountType: string;
  discountProofFiles: string[];
  proposalNotes: string;
  createdAt: string;
}

export default function LeadsList() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/leads");
      const result = await response.json();
      
      if (result.success) {
        setLeads(result.leads);
      } else {
        setError(result.error || "Failed to fetch leads");
      }
    } catch (err) {
      setError("Failed to connect to server");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-[#002B6D] mx-auto mb-4" />
          <p className="text-slate-600">Loading leads...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-red-600 text-center">{error}</p>
            <Button onClick={fetchLeads} className="w-full mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-[#002B6D]">Solar Proposal Leads</h1>
            <p className="text-slate-600 mt-2">
              {leads.length} {leads.length === 1 ? "lead" : "leads"} submitted
            </p>
          </div>
          <Link href="/">
            <Button className="bg-[#002B6D] hover:bg-[#002B6D]/90">
              + New Lead
            </Button>
          </Link>
        </div>

        {leads.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 text-lg">No leads submitted yet</p>
              <p className="text-slate-400 mt-2">Submit a new proposal to see it here</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {leads.map((lead) => (
              <Card key={lead.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="bg-slate-100 border-b">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl text-[#002B6D]">
                        {lead.firstName} {lead.lastName}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-2 text-sm text-slate-600">
                        <Calendar className="w-4 h-4" />
                        {new Date(lead.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <CheckCircle2 className="w-6 h-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Customer Info */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-[#002B6D] text-sm uppercase tracking-wider mb-3">
                        Customer Details
                      </h3>
                      <div className="flex items-start gap-2 text-sm">
                        <Phone className="w-4 h-4 text-slate-400 mt-0.5" />
                        <span>{lead.phone}</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                        <span className="break-all">{lead.email}</span>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                        <span className="break-words">{lead.address}</span>
                      </div>
                    </div>

                    {/* Consultant Info */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-[#002B6D] text-sm uppercase tracking-wider mb-3">
                        Energy Consultant
                      </h3>
                      <p className="font-medium text-sm">{lead.energyConsultant}</p>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span>{lead.consultantPhone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-slate-400" />
                        <span className="break-all">{lead.consultantEmail}</span>
                      </div>
                    </div>

                    {/* Utility Info */}
                    <div className="space-y-2">
                      <h3 className="font-semibold text-[#002B6D] text-sm uppercase tracking-wider mb-3">
                        Utility Information
                      </h3>
                      <div className="text-sm space-y-1">
                        <p>
                          <span className="font-medium">Provider:</span> {lead.utilityProvider}
                        </p>
                        <p>
                          <span className="font-medium">Rate Type:</span> {lead.rateType}
                        </p>
                        <p>
                          <span className="font-medium">Avg. Bill:</span> {lead.averageBill}
                        </p>
                      </div>
                    </div>

                    {/* System Info */}
                    <div className="space-y-2">
                      <h3 className="font-semibold text-[#002B6D] text-sm uppercase tracking-wider mb-3">
                        System Details
                      </h3>
                      <div className="text-sm space-y-1">
                        <p>
                          <span className="font-medium">Add-on:</span> {lead.systemAddon}
                        </p>
                        <p>
                          <span className="font-medium">Removal:</span> {lead.systemRemoval}
                        </p>
                        <p>
                          <span className="font-medium">Discount:</span> {lead.discountType}
                        </p>
                      </div>
                    </div>

                    {/* Files */}
                    {(lead.usageInfoFiles.length > 0 || lead.discountProofFiles.length > 0) && (
                      <div className="col-span-full space-y-2">
                        <h3 className="font-semibold text-[#002B6D] text-sm uppercase tracking-wider mb-3">
                          Uploaded Files
                        </h3>
                        {lead.usageInfoFiles.length > 0 && (
                          <div className="text-sm">
                            <span className="font-medium">Usage Info:</span>
                            <ul className="ml-4 mt-1 list-disc">
                              {lead.usageInfoFiles.map((file, idx) => (
                                <li key={idx}>
                                  <a
                                    href={`/uploads/${file}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline"
                                  >
                                    {file}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {lead.discountProofFiles.length > 0 && (
                          <div className="text-sm">
                            <span className="font-medium">Discount Proof:</span>
                            <ul className="ml-4 mt-1 list-disc">
                              {lead.discountProofFiles.map((file, idx) => (
                                <li key={idx}>
                                  <a
                                    href={`/uploads/${file}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline"
                                  >
                                    {file}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Notes */}
                    <div className="col-span-full">
                      <h3 className="font-semibold text-[#002B6D] text-sm uppercase tracking-wider mb-3">
                        Proposal Notes
                      </h3>
                      <p className="text-sm bg-slate-50 p-3 rounded border">{lead.proposalNotes}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
