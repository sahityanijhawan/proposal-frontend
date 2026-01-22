import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLocation } from "wouter";
import { GoogleMap, MarkerF, Autocomplete, useJsApiLoader } from "@react-google-maps/api";
import { 
  MapPin, 
  Upload, 
  Sun, 
  Zap, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  FileText,
  Home,
  DollarSign
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";

// Asset import
import heroImage from "@assets/generated_images/solar_panels_on_a_modern_home_roof_with_blue_sky.png";

// Schema Definition
const formSchema = z.object({
  first_name: z.string().min(2, "First name is required"),
  last_name: z.string().min(2, "Last name is required"),
  phone: z.string().min(14, "Valid phone number (XXX)-XXX-XXXX is required"),
  email: z.string().email("Valid email is required"),
  address: z.string().min(5, "Address is required"),
  address_lat: z.string().min(1, "Please select a verified address from the suggestions or pin"), // Required field
  address_lng: z.string().min(1, "Please select a verified address from the suggestions or pin"), // Required field
  energy_consultant: z.string().min(1, "Energy Consultant is required"),
  consultant_phone: z.string().min(10, "Valid phone number is required"),
  consultant_email: z.string().email("Valid email is required"),
  utility_provider: z.string().min(1, "Utility Provider is required"),
  rate_type: z.string().min(1, "Rate Type is required"),
  average_bill: z.string().min(1, "Average Bill is required"),
  system_addon: z.enum(["Yes", "No"], { required_error: "Selection required" }),
  system_removal: z.enum(["Yes", "No"], { required_error: "Selection required" }),
  usage_info: z.any().optional(), // Changed to file upload
  discount_type: z.string().min(1, "Discount Type is required").refine(val => val !== "", "Discount Type is required"),
  discount_proof: z.any().optional(), // FileList or null
  proposal_notes: z.string().min(1, "Proposal Notes are required"),
}).refine((data) => {
  if (data.discount_type && data.discount_type !== "none" && (!data.discount_proof || data.discount_proof.length === 0)) {
    return false;
  }
  return true;
}, {
  message: "Proof of discount is required when a discount is selected",
  path: ["discount_proof"],
});

type FormValues = z.infer<typeof formSchema>;

export default function LeadForm() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [mapCenter, setMapCenter] = useState({ lat: 34.0522, lng: -118.2437 }); // Default LA
  const [discountSelected, setDiscountSelected] = useState(false);
  
  // Google Maps State
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markerPosition, setMarkerPosition] = useState<{ lat: number; lng: number } | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  // Check if Google Maps API is loaded globally (from index.html)
  useEffect(() => {
    const checkGoogleMaps = () => {
      if (window.google && window.google.maps) {
        setIsMapLoaded(true);
        // If form has values, set marker. Otherwise keep empty for verification requirement.
        const latVal = form.getValues("address_lat");
        const lngVal = form.getValues("address_lng");
        
        if (latVal && lngVal) {
          const lat = parseFloat(latVal);
          const lng = parseFloat(lngVal);
          setMarkerPosition({ lat, lng });
          setMapCenter({ lat, lng });
        } else {
          // No default marker - user must select address to verify
          setMarkerPosition(null);
        }
      }
    };

    const interval = setInterval(checkGoogleMaps, 500);
    checkGoogleMaps();

    return () => clearInterval(interval);
  }, []);

  // Handle Map Load
  const onMapLoad = (mapInstance: google.maps.Map) => {
    setMap(mapInstance);
  };

  // Handle Autocomplete Load
  const onAutocompleteLoad = (autocomplete: google.maps.places.Autocomplete) => {
    autocompleteRef.current = autocomplete;
  };

  // Track if user has dragged the pin
  const [hasDragged, setHasDragged] = useState(false);

  // Handle Place Changed
  const onPlaceChanged = () => {
    if (autocompleteRef.current) {
      const place = autocompleteRef.current.getPlace();
      if (place.geometry && place.geometry.location) {
        setHasDragged(false); // Reset drag state so message shows again for new address
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        
        setMarkerPosition({ lat, lng });
        setMapCenter({ lat, lng });
        map?.panTo({ lat, lng });
        map?.setZoom(18); // Zoom in on address

        form.setValue("address", place.formatted_address || "");
        form.setValue("address_lat", lat.toString());
        form.setValue("address_lng", lng.toString());
      }
    }
  };

  // Handle Marker Drag End
  const onMarkerDragEnd = (e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      setMarkerPosition({ lat, lng });
      form.setValue("address_lat", lat.toString());
      form.setValue("address_lng", lng.toString());
      setHasDragged(true); // Ensure message is hidden
    }
  };

  // Handle Marker Drag Start
  const onMarkerDragStart = () => {
    setHasDragged(true); // Hide message immediately when starting to drag
  };

  // Phone Number formatting helper
  const formatPhoneNumber = (value: string) => {
    if (!value) return value;
    const phoneNumber = value.replace(/[^\d]/g, "");
    const phoneNumberLength = phoneNumber.length;
    if (phoneNumberLength < 4) return phoneNumber;
    if (phoneNumberLength < 7) {
      return `(${phoneNumber.slice(0, 3)})-${phoneNumber.slice(3)}`;
    }
    return `(${phoneNumber.slice(0, 3)})-${phoneNumber.slice(3, 6)}-${phoneNumber.slice(6, 10)}`;
  };
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      phone: "",
      email: "",
      address: "",
      address_lat: "", // Start empty to force verification
      address_lng: "", // Start empty to force verification
      energy_consultant: "",
      consultant_phone: "",
      consultant_email: "",
      utility_provider: "",
      rate_type: "",
      average_bill: "",
      system_addon: "No",
      system_removal: "No",
      usage_info: "",
      discount_type: "none",
      proposal_notes: "",
    },
  });

  // Watch discount type to toggle requirement visual
  const watchDiscountType = form.watch("discount_type");
  useEffect(() => {
    setDiscountSelected(!!watchDiscountType && watchDiscountType !== "none");
  }, [watchDiscountType]);

  // Media Query for Desktop (lg breakpoint is 1024px)
  const [isDesktop, setIsDesktop] = useState(true);
  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  const mapContent = (
    <Card className="overflow-hidden shadow-lg border-none h-full">
      <div className="bg-slate-100 p-4 border-b border-slate-200">
        <h3 className="font-semibold text-sm text-slate-600 uppercase tracking-wider flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          Location Verification
        </h3>
      </div>
      <div className="aspect-square bg-slate-200 relative group h-[400px] w-full">
        {isMapLoaded ? (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            center={mapCenter}
            zoom={13}
            onLoad={onMapLoad}
            options={{
              mapTypeControl: true,
              streetViewControl: true,
              fullscreenControl: true,
            }}
          >
            {markerPosition && (
              <MarkerF
                position={markerPosition}
                draggable={true}
                onDragStart={onMarkerDragStart}
                onDragEnd={onMarkerDragEnd}
                animation={google.maps.Animation.DROP}
              />
            )}
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500">
              Loading Map...
          </div>
        )}
        
        {!isMapLoaded && (
          <>
          {/* Simulated Map UI Fallback */}
          <div 
            className="absolute inset-0 opacity-50 bg-cover bg-center pointer-events-none"
            style={{ 
              backgroundImage: `url('https://maps.googleapis.com/maps/api/staticmap?center=34.0522,-118.2437&zoom=13&size=600x600&maptype=roadmap&key=${import.meta.env.VITE_GOOGLE_API_KEY || ""}')`,
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center'
            }}
          ></div>
          </>
        )}
        
        
        <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur p-3 rounded-lg text-xs text-slate-600 shadow-sm border border-slate-200 pointer-events-none">
          {form.watch("address_lat") ? (
             <>
              <div className="font-mono text-blue-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Location Verified
              </div>
              <div className="font-mono">Lat: {parseFloat(form.watch("address_lat") || "0").toFixed(6)}</div>
              <div className="font-mono">Lng: {parseFloat(form.watch("address_lng") || "0").toFixed(6)}</div>
             </>
          ) : (
            <div className="text-amber-600 font-bold flex items-center gap-1">
               <AlertCircle className="w-3 h-3" /> Location Not Verified
            </div>
          )}
          <div className="mt-1 text-slate-400 italic">Search address or drag marker to verify</div>
        </div>
      </div>
    </Card>
  );

  async function onSubmit(data: FormValues) {
    setIsSubmitting(true);

    // LOGGING FOR USER VERIFICATION
    console.group("🚀 Form Submission Data Payload");
    console.log("This data will be sent to all endpoints:");
    console.table(data);
    console.groupEnd();

    try {
      // In a real scenario, we use FormData to send the file
      const formData = new FormData();
      
      // Append simple text fields
      Object.keys(data).forEach(key => {
        if (key !== "discount_proof" && key !== "usage_info") {
          const value = data[key as keyof FormValues];
          if (value !== undefined && value !== null) {
             formData.append(key, value.toString());
          }
        }
      });

      // Append discount file if exists
      if (data.discount_proof && data.discount_proof.length > 0) {
        Array.from(data.discount_proof as FileList).forEach((file) => {
          formData.append("discount_proof", file);
        });
      }

      // Append usage info file if exists
      if (data.usage_info && data.usage_info.length > 0) {
        Array.from(data.usage_info as FileList).forEach((file) => {
          formData.append("usage_info", file);
        });
      }

      // --- SUBMIT TO BACKEND API (PRIMARY) - Fire and forget ---
      // fetch("/api/leads", {
      //   method: "POST",
      //   body: formData,
      // }).then(res => res.json()).then(result => {
      //   if (result.success) {
      //     console.log("✓ Saved to database:", result.lead);
      //   } else {
      //     console.error("Database save failed:", result.error);
      //   }
      // }).catch(apiError => console.error("Backend API error:", apiError));

      // --- SUBMIT TO PHP BACKEND (HOSTINGER) - Fire and forget ---
      // fetch("submit-lead.php", {
      //   method: "POST",
      //   body: formData
      // }).then(() => console.log("Submitted to PHP Backend"))
      //   .catch(phpError => console.warn("PHP Submission failed:", phpError));

      //   // --- GoHighLevel Webhook Integration ---
      //   // Note: Client-side integration works with no-cors
      //   const GHL_WEBHOOK_URL = "https://services.leadconnectorhq.com/hooks/5Q5IFAnmLTXYl8sJl4QA/webhook-trigger/c295e275-537f-42f6-9c29-0882953325ee";
        
      //   try {
      //     const ghlPayload = { ...data };
      //     if (ghlPayload.discount_proof) delete (ghlPayload as any).discount_proof;
      //     if (ghlPayload.usage_info) delete (ghlPayload as any).usage_info;
          
      //     if (data.discount_proof && data.discount_proof.length > 0) {
      //       (ghlPayload as any).has_discount_proof = "Yes";
      //       (ghlPayload as any).discount_proof_filename = Array.from(data.discount_proof as FileList).map(f => f.name).join(", ");
      //     }
          
      //     if (data.usage_info && data.usage_info.length > 0) {
      //       (ghlPayload as any).has_usage_info = "Yes";
      //       (ghlPayload as any).usage_info_filename = Array.from(data.usage_info as FileList).map(f => f.name).join(", ");
      //     }

      //     const ghlFormData = new URLSearchParams();
      //     Object.keys(ghlPayload).forEach(key => {
      //         const value = (ghlPayload as any)[key];
      //         if (value !== undefined && value !== null) {
      //             ghlFormData.append(key, typeof value === 'object' ? JSON.stringify(value) : value.toString());
      //         }
      //     });

      //     fetch(GHL_WEBHOOK_URL, {
      //       method: "POST",
      //       body: ghlFormData,
      //       mode: "no-cors" 
      //     }).catch(err => console.error("GHL Webhook Error:", err));
      //   } catch (err) {
      //     console.error("GHL Webhook Error:", err);
      //   }

        // --- SUBMIT TO GOOGLE APPS SCRIPT (DRIVE) ---
        // REPLACE THIS URL WITH YOUR DEPLOYED GOOGLE APPS SCRIPT URL
        // const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxW5YIwICpVpYAmcWtJ3DUp9thJMxbGibB9T2Vu3Y10SPOvIvyVT4dMFhQr8tzraw7e/exec";  

        // if (GOOGLE_SCRIPT_URL) {
        //     console.log("Uploading to Google Drive via Apps Script...");

        //     // Helper to convert file to Base64
        //     const fileToBase64 = (file: File): Promise<{name: string, type: string, base64: string}> => {
        //         return new Promise((resolve, reject) => {
        //             const reader = new FileReader();
        //             reader.readAsDataURL(file);
        //             reader.onload = () => {
        //                 const result = reader.result as string;
        //                 // Remove "data:*/*;base64," prefix
        //                 const base64 = result.split(',')[1]; 
        //                 resolve({
        //                     name: file.name,
        //                     type: file.type,
        //                     base64: base64
        //                 });
        //             };
        //             reader.onerror = error => reject(error);
        //         });
        //     };

        //     // Prepare payload
        //     const scriptPayload: any = { ...data };
        //     // Remove raw FileLists
        //     delete scriptPayload.discount_proof;
        //     delete scriptPayload.usage_info;

        //     // Process Discount Files
        //     if (data.discount_proof && data.discount_proof.length > 0) {
        //       const files = Array.from(data.discount_proof as FileList);
        //       scriptPayload.discount_files = await Promise.all(files.map(f => fileToBase64(f)));
        //     }

        //     // Process Usage Files
        //     if (data.usage_info && data.usage_info.length > 0) {
        //       const files = Array.from(data.usage_info as FileList);
        //       scriptPayload.usage_files = await Promise.all(files.map(f => fileToBase64(f)));
        //     }

        //     // Send to Apps Script
        //     console.log("Sending payload to Google Apps Script:", JSON.stringify(scriptPayload).substring(0, 500) + "...");
        //     fetch(GOOGLE_SCRIPT_URL, {
        //       method: "POST",
        //       mode: "no-cors", 
        //       headers: { "Content-Type": "text/plain" }, 
        //       body: JSON.stringify(scriptPayload)
        //     }).then(() => console.log("✓ Sent to Google Apps Script successfully")).catch(e => console.error("✗ Google Script Error:", e));
        // }

        // fetch(`${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/submit-lead`, {
        //   method: 'POST',
        //   body: formData,
        // }).then((response) => console.log("✓ Sent to Node API successfully", response)).catch(e => console.error("✗ Node API Error:", e));
        
        // // Mock success
        // setIsSuccess(true);
        // /* toast({
        //   title: "Proposal Submitted",
        //   description: "Your solar proposal request has been sent successfully.",
        //   variant: "default",
        // }); */

        const response = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/submit-lead`, {
          method: 'POST',
          body: formData, // Browser handles boundary and content-type automatically
        });
    
        if (response.ok) {
          setIsSuccess(true);
          // toast({ title: "Success", description: "Lead and files synced successfully!" });
        }
        
        window.scrollTo(0, 0);
    } catch (error) {
      console.error(error);
      toast({
        title: "Submission Failed",
        description: "There was a problem sending your request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen font-sans antialiased text-slate-900">
      {/* Success Dialog (Custom Implementation) */}
      {isSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          
          {/* Dialog Content */}
          <div className="relative z-50 w-full max-w-md bg-white rounded-lg shadow-xl p-6 mx-4 animate-in fade-in zoom-in-95 duration-200">
             <div className="flex flex-col items-center text-center space-y-4 pt-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-2">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-[#002B6D]">Submission Received!</h2>
                <p className="text-center text-base text-slate-600">
                   Your proposal request has been successfully submitted to our team. We'll be in touch shortly.
                </p>
             </div>
             <div className="mt-8 flex justify-center pb-2">
                <Button 
                  className="w-full sm:w-auto min-w-[200px] bg-[#002B6D] hover:bg-[#002B6D]/90"
                  onClick={() => {
                    setIsSuccess(false);
                    form.reset();
                    // window.scrollTo(0, 0);
                    location.reload();
                  }}
                >
                  Submit Another Request
                </Button>
             </div>
          </div>
        </div>
      )}

      {/* Full-Screen Fixed Background with Overlay */}
      <div className="fixed inset-0 z-0">
        <img 
          src={heroImage} 
          alt="Background" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#002B6D]/85" />
      </div>

      {/* Main Container */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen py-[90px] px-4">
        
        {/* Form Card */}
        <div className="w-full max-w-[900px] bg-[#fdfaf4] shadow-2xl md:p-10 p-6 rounded-xl">
          
          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="font-bold text-[#002B6D] pb-2">
              Proposal Request
            </h1>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              {/* Customer Information Section */}
              <div className="space-y-4">
                <h3 className="font-semibold text-[#002B6D] pb-2 mb-4">
                  Customer Information
                </h3>

                {/* 3-Column Grid for Name & Phone */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="first_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">First Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John" {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="last_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Last Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Doe" {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Phone Number</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="(555)-123-4567" 
                            {...field} 
                            onChange={(e) => {
                              const formatted = formatPhoneNumber(e.target.value);
                              if (formatted.replace(/[^\d]/g, "").length <= 10) {
                                field.onChange(formatted);
                              }
                            }}
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* 2-Column Grid for Email & Consultant */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Email Address</FormLabel>
                        <FormControl>
                          <Input placeholder="john@example.com" type="email" {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="energy_consultant"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Energy Consultant</FormLabel>
                        <FormControl>
                          <Input placeholder="Consultant Name" {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* 2-Column Grid for Consultant Contact Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="consultant_phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Consultant Phone</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="(555)-123-4567" 
                            {...field} 
                            onChange={(e) => {
                              const formatted = formatPhoneNumber(e.target.value);
                              if (formatted.replace(/[^\d]/g, "").length <= 10) {
                                field.onChange(formatted);
                              }
                            }}
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="consultant_email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Consultant Email</FormLabel>
                        <FormControl>
                          <Input placeholder="consultant@example.com" type="email" {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Address Section */}
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Property Address</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground z-10" />
                            {isMapLoaded ? (
                              <Autocomplete
                                onLoad={onAutocompleteLoad}
                                onPlaceChanged={onPlaceChanged}
                              >
                                <Input 
                                  placeholder="123 Solar Way, Sunnyvale CA" 
                                  className="pl-9" 
                                  {...field} 
                                  onChange={(e) => {
                                    field.onChange(e);
                                  }}
                                />
                              </Autocomplete>
                            ) : (
                              <Input 
                                placeholder="Loading Google Maps..." 
                                className="pl-9" 
                                disabled
                                {...field}
                              />
                            )}
                          </div>
                        </FormControl>
                        {form.watch("address_lat") && !hasDragged && (
                          <p className="text-sm text-[#c9a53a] mt-1.5 ml-1 italic">
                            Drag the pin to the accurate location
                          </p>
                        )}
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />

                  {/* Google Map */}
                  <div className="w-full h-[300px] border border-gray-200 rounded-md overflow-hidden relative">
                    {isMapLoaded ? (
                      <GoogleMap
                        mapContainerStyle={{ width: '100%', height: '100%' }}
                        center={mapCenter}
                        zoom={13}
                        onLoad={onMapLoad}
                        options={{
                          mapTypeControl: true,
                          streetViewControl: true,
                          fullscreenControl: true,
                        }}
                      >
                        {markerPosition && (
                          <MarkerF
                            position={markerPosition}
                            draggable={true}
                            onDragEnd={onMarkerDragEnd}
                            animation={google.maps.Animation.DROP}
                          />
                        )}
                      </GoogleMap>
                    ) : (
                      <div className="flex items-center justify-center h-full bg-gray-100 text-gray-500">
                        Loading Map...
                      </div>
                    )}
                    
                    {/* Verification Badge Overlay */}
                    <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur px-3 py-2 rounded shadow text-xs">
                       {form.watch("address_lat") ? (
                          <div className="flex items-center gap-2 text-[#002B6D] font-bold">
                             <CheckCircle2 className="w-4 h-4" /> 
                             <span>Location Verified ({parseFloat(form.watch("address_lat")).toFixed(4)}, {parseFloat(form.watch("address_lng")).toFixed(4)})</span>
                          </div>
                       ) : (
                          <div className="flex items-center gap-2 text-amber-600 font-bold">
                             <AlertCircle className="w-4 h-4" /> Location Not Verified
                          </div>
                       )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Energy Profile Section */}
              <div className="space-y-4 pt-4">
                <h3 className="text-lg font-semibold text-[#002B6D] border-b border-gray-200 pb-2 mb-4">
                  Energy Profile
                </h3>
                
                {/* 3-Column Grid for Utility Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="utility_provider"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Utility Provider</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. PG&E" {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rate_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Rate Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select Rate Type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="CARE">CARE</SelectItem>
                            <SelectItem value="NON-CARE">NON-CARE</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="average_bill"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Average Bill ($)</FormLabel>
                        <FormControl>
                          <Input placeholder="250" type="number" {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* 2-Column Grid for System Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <FormField
                      control={form.control}
                      name="system_addon"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel className="text-[#002B6D]">System Add-on?</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-row space-x-4"
                            >
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="Yes" />
                                </FormControl>
                                <FormLabel className="font-normal">Yes</FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="No" />
                                </FormControl>
                                <FormLabel className="font-normal">No</FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage className="text-red-500" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="system_removal"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel className="text-[#002B6D]">System Removal?</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-row space-x-4"
                            >
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="Yes" />
                                </FormControl>
                                <FormLabel className="font-normal">Yes</FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="No" />
                                </FormControl>
                                <FormLabel className="font-normal">No</FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage className="text-red-500" />
                        </FormItem>
                      )}
                    />
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={form.control}
                    name="usage_info"
                    render={({ field: { value, onChange, ...field } }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D]">Upload Usage Info (Optional)</FormLabel>
                        <FormControl>
                          <Input 
                            {...field}
                            type="file"
                            multiple
                            accept="image/*,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            onChange={(e) => {
                              onChange(e.target.files);
                            }}
                            className="pt-2"
                          />
                        </FormControl>
                        <FormDescription>Upload bill or usage graph</FormDescription>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Discount Section */}
              <div className="space-y-4 pt-4">
                 <h3 className="font-semibold text-[#002B6D] pb-2 mb-4">
                    Discount Options
                 </h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="discount_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Discount Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select discount type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              <SelectItem value="military">Military</SelectItem>
                              <SelectItem value="first_responder">First Responder</SelectItem>
                              <SelectItem value="referral">Referral</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage className="text-red-500" />
                        </FormItem>
                      )}
                    />

                    {discountSelected && (
                      <FormField
                        control={form.control}
                        name="discount_proof"
                        render={({ field: { value, onChange, ...field } }) => (
                          <FormItem>
                            <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Proof of Discount</FormLabel>
                            <FormControl>
                              <Input 
                                {...field}
                                type="file"
                                multiple
                                accept="image/*,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                onChange={(e) => {
                                  onChange(e.target.files);
                                }}
                                className="pt-2"
                              />
                            </FormControl>
                            <FormMessage className="text-red-500" />
                          </FormItem>
                        )}
                      />
                    )}
                 </div>
              </div>

              {/* Notes Section - Styled like Certification */}
              <div className="bg-[#e6f0ff] p-4 rounded-md border border-blue-100 space-y-4">
                 <h3 className="font-semibold text-[#10305f]">
                    Additional Notes
                 </h3>
                 <FormField
                    control={form.control}
                    name="proposal_notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[#002B6D] after:content-['*'] after:ml-0.5 after:text-red-500">Proposal Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter any specific requirements or notes for the proposal..." 
                            className="bg-white min-h-[100px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
              </div>

              <div className="pt-4 flex justify-center">
                <Button 
                  type="submit" 
                  className="w-full md:w-auto md:min-w-[300px] h-12 text-lg font-semibold bg-[#002B6D] hover:bg-[#002050] text-white shadow-lg rounded-md"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Submitting Application...
                    </>
                  ) : (
                    "Submit Application"
                  )}
                </Button>
              </div>

            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
