import type { MockedObject } from "vitest";
import { TestBed } from "@angular/core/testing";
import { AppComponent } from "./app.component";
import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestService } from "./services/test.service";
import { FileService } from "./services/file.service";
import { MatSnackBarModule, MatSnackBarRef, TextOnlySnackBar } from "@angular/material/snack-bar";
import { of, throwError } from "rxjs";

describe("AppComponent", () => {
    let testServiceSpy: MockedObject<Pick<TestService, "startTest" | "stopTest" | "getStatus">>;
    let fileServiceSpy: MockedObject<Pick<FileService, "deleteFile">>;

    beforeEach(async () => {
        testServiceSpy = {
            startTest: vi.fn().mockName("TestService.startTest"),
            stopTest: vi.fn().mockName("TestService.stopTest"),
            getStatus: vi.fn().mockName("TestService.getStatus"),
        };
        fileServiceSpy = {
            deleteFile: vi.fn().mockName("FileService.deleteFile"),
        };

        testServiceSpy.getStatus.mockReturnValue(of({ status: "IDLE", data: [] }));

        await TestBed.configureTestingModule({
            imports: [AppComponent, MatSnackBarModule],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: TestService, useValue: testServiceSpy },
                { provide: FileService, useValue: fileServiceSpy },
            ],
        }).compileComponents();
    });

    it("should create the app", () => {
        const { componentInstance } = TestBed.createComponent(AppComponent);
        expect(componentInstance).toBeTruthy();
    });

    it("should have the correct title value", () => {
        const { componentInstance } = TestBed.createComponent(AppComponent);
        expect(componentInstance.title).toBe("ThrashBuddy");
    });

    it("should render title in the DOM", () => {
        const fixture = TestBed.createComponent(AppComponent);
        fixture.detectChanges();
        const compiled = fixture.nativeElement as HTMLElement;
        expect(compiled.querySelector("h1")?.textContent).toContain("ThrashBuddy");
    });

    describe("computed signals", () => {
        it("should detect isIdle status", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            componentInstance.testStatus.set({ status: "IDLE" });
            expect(componentInstance.isIdle()).toBe(true);
            expect(componentInstance.isRunning()).toBe(false);
            expect(componentInstance.isStopping()).toBe(false);
        });
    });

    describe("configuration logic", () => {
        it("should populate memory options on CPU change", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            componentInstance.selectedCpu = "1024m";
            componentInstance.onCpuChange();
            expect(componentInstance.memoryOptions.length).toBeGreaterThan(0);
            expect(componentInstance.selectedMemory).toBeDefined();
        });

        it("should fallback to empty memory options if CPU is unknown", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            componentInstance.selectedCpu = "non-existent-cpu";
            componentInstance.onCpuChange();
            expect(componentInstance.memoryOptions).toEqual([]);
        });

        it("should parse environment variables correctly", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            const input = "VAR1=value1\nVAR2=value2";
            const parsed = componentInstance["parseEnvVars"](input);
            expect(parsed).toEqual([
                { name: "VAR1", value: "value1" },
                { name: "VAR2", value: "value2" },
            ]);
        });
    });

    describe("status updates", () => {
        beforeEach(() => vi.useFakeTimers());
        afterEach(() => vi.useRealTimers());

        it("should call getStatus periodically", () => {
            const fixture = TestBed.createComponent(AppComponent);
            const app = fixture.componentInstance;
            const getStatusSpy = vi.spyOn(app, "getStatus");

            fixture.detectChanges();
            vi.advanceTimersByTime(10000);

            expect(getStatusSpy).toHaveBeenCalledTimes(2);
        });

        it("should retry on getStatus failure", () => {
            vi.spyOn(console, "error").mockReturnValue(undefined);
            const fixture = TestBed.createComponent(AppComponent);
            const app = fixture.componentInstance;

            let callCount = 0;
            testServiceSpy.getStatus.mockImplementation(() => {
                callCount++;
                return callCount === 1 ? throwError(() => new Error("Fail")) : of({ status: "IDLE", data: [] });
            });

            app.getStatus();
            vi.advanceTimersByTime(1000);

            expect(testServiceSpy.getStatus).toHaveBeenCalledTimes(2);
        });

        it("should fallback to empty files array when response.data is undefined", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            testServiceSpy.getStatus.mockReturnValue(of({ status: "IDLE" }));

            componentInstance.getStatus();

            expect(componentInstance.files()).toEqual([]);
        });

        it("should take the agent limit from the status response", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            testServiceSpy.getStatus.mockReturnValue(of({ status: "IDLE", maxLoadAgents: 3 }));

            componentInstance.getStatus();

            expect(componentInstance.maxLoadAgents()).toBe(3);
            expect(componentInstance.loadAgents).toBe(3);
        });

        it("should keep the default agent limit when the status response has none", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            testServiceSpy.getStatus.mockReturnValue(of({ status: "IDLE" }));

            componentInstance.getStatus();

            expect(componentInstance.maxLoadAgents()).toBe(50);
            expect(componentInstance.loadAgents).toBe(5);
        });
    });

    describe("run and stop test", () => {
        it("should call startTest", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            testServiceSpy.startTest.mockReturnValue(of({ success: true }));

            componentInstance.runTest();

            expect(testServiceSpy.startTest).toHaveBeenCalled();
            expect(testServiceSpy.getStatus).toHaveBeenCalled();
        });

        it("should handle error in runTest", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            testServiceSpy.startTest.mockReturnValue(throwError(() => new Error("fail")));
            const errorSpy = vi.spyOn(componentInstance as any, "showError").mockReturnValue(undefined);

            componentInstance.runTest();

            expect(errorSpy).toHaveBeenCalledWith("Start", expect.any(Error));
            expect(componentInstance.testStatus()).toEqual({ status: "ERROR" });
        });

        it("should call stopTest", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            testServiceSpy.stopTest.mockReturnValue(of({ success: true }));

            componentInstance.stopTest();

            expect(testServiceSpy.stopTest).toHaveBeenCalled();
            expect(testServiceSpy.getStatus).toHaveBeenCalled();
        });

        it("should handle error in stopTest", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            testServiceSpy.stopTest.mockReturnValue(throwError(() => new Error("fail")));
            const errorSpy = vi.spyOn(componentInstance as any, "showError").mockReturnValue(undefined);

            componentInstance.stopTest();

            expect(errorSpy).toHaveBeenCalledWith("Stop", expect.any(Error));
            expect(componentInstance.testStatus()).toEqual({ status: "ERROR" });
        });
    });

    describe("file actions", () => {
        it("should call deleteFile and refresh status", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            fileServiceSpy.deleteFile.mockReturnValue(of({ success: true }));

            componentInstance.deleteFile("test.txt");

            expect(fileServiceSpy.deleteFile).toHaveBeenCalledWith("test.txt");
            expect(testServiceSpy.getStatus).toHaveBeenCalled();
        });

        it("should handle error in deleteFile", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            vi.spyOn(componentInstance as any, "showError").mockReturnValue(undefined);
            fileServiceSpy.deleteFile.mockReturnValue(throwError(() => new Error("fail")));

            componentInstance.deleteFile("test.txt");

            expect(componentInstance["showError"]).toHaveBeenCalledWith("Delete: test.txt", expect.any(Error));
        });
    });

    describe("external links", () => {
        it("should open correct URL for openFiles", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            vi.spyOn(window, "open").mockReturnValue(null);
            componentInstance.openFiles();
            expect(window.open).toHaveBeenCalledWith(expect.stringMatching(/minio/), "_blank");
        });

        it("should open correct URL for openMonitoring", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            vi.spyOn(window, "open").mockReturnValue(null);
            componentInstance.openMonitoring();
            expect(window.open).toHaveBeenCalledWith(expect.stringMatching(/grafana/), "_blank");
        });
    });

    describe("lifecycle", () => {
        it("should cleanup subscriptions on destroy", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            const spy = vi.spyOn(componentInstance["destroy$"], "next").mockReturnValue(undefined);
            componentInstance.ngOnDestroy();
            expect(spy).toHaveBeenCalled();
        });
    });

    describe("error fallback", () => {
        it("should fallback to 'Unknown error' in showError", () => {
            const { componentInstance } = TestBed.createComponent(AppComponent);
            vi.spyOn(console, "error").mockReturnValue(undefined);
            const snackSpy = vi
                .spyOn(componentInstance["snackBar"], "open")
                .mockReturnValue({} as MatSnackBarRef<TextOnlySnackBar>);

            const weirdError = {};
            componentInstance["showError"]("Something broke", weirdError);

            expect(snackSpy).toHaveBeenCalledWith("Something broke: Unknown error", "Close", expect.any(Object));
        });
    });
});
